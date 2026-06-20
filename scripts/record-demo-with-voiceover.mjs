import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const outputDir = join(rootDir, "recordings");
const tempVideoDir = join(outputDir, ".playwright");
const url = process.env.KATAAR_URL || "http://127.0.0.1:3005";
const outputName = `kataar-live-demo-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const rawVideoPath = join(outputDir, `${outputName}.webm`);
const voiceoverPath = join(outputDir, `${outputName}-voiceover.mp3`);
const fallbackVoiceoverPath = join(outputDir, `${outputName}-voiceover.wav`);
const finalVideoPath = join(outputDir, `${outputName}.mp4`);

const voiceoverText =
  process.env.KATAAR_VOICEOVER ||
  [
    "This is Kataar, a LingBot world for Indian bureaucracy.",
    "First, the citizen says only Aadhaar is available. The clerk rejects the file.",
    "Then the correct documents are given: Aadhaar and ration card.",
    "The clerk stamps the paper. This is the rejection loop, shown as a live world, not a quiz.",
  ].join(" ");

loadDotEnv();
mkdirSync(outputDir, { recursive: true });
mkdirSync(tempVideoDir, { recursive: true });

let serverProcess = null;

try {
  if (!(await isUrlReady(url))) {
    serverProcess = startNextServer(url);
    await waitForUrl(url, 30_000);
  }

  const capturedVideo = await recordDemo();
  renameSync(capturedVideo, rawVideoPath);

  const audioPath = await createVoiceover();
  await muxAudioVideo(rawVideoPath, audioPath, finalVideoPath);

  console.log(`Recorded demo video: ${finalVideoPath}`);
} finally {
  if (serverProcess) {
    serverProcess.kill();
  }
}

async function recordDemo() {
  const browser = await launchBrowser();
  const context = await browser.newContext({
    recordVideo: {
      dir: tempVideoDir,
      size: { height: 720, width: 1280 },
    },
    viewport: { height: 720, width: 1280 },
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    const text = message.text();
    if (
      text.includes("scene started") ||
      text.includes("image_accepted") ||
      text.includes("Start failed") ||
      text.includes("status")
    ) {
      console.log(`[browser] ${text}`);
    }
  });
  const sceneStarted = waitForConsole(page, "scene started", 55_000);

  await page.goto(url, { timeout: 45_000, waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "I only have Aadhaar" }).waitFor({
    timeout: 45_000,
  });

  await Promise.race([sceneStarted, sleep(35_000)]);
  await sleep(3000);
  await page.keyboard.down("w");
  await sleep(2500);
  await page.keyboard.up("w");
  await sleep(2000);

  await page.getByRole("button", { name: "I only have Aadhaar" }).click();
  await sleep(10_000);

  await page
    .getByRole("button", { name: "I have Aadhaar and Ration Card" })
    .click();
  await sleep(18_000);

  const video = page.video();
  await context.close();
  await browser.close();

  if (!video) {
    throw new Error("Playwright did not produce a video recording.");
  }

  return video.path();
}

async function launchBrowser() {
  const attempts = [
    { channel: "chrome" },
    { channel: "msedge" },
    {},
  ];

  let lastError = null;
  for (const attempt of attempts) {
    try {
      return await chromium.launch({
        ...attempt,
        args: [
          "--autoplay-policy=no-user-gesture-required",
          "--use-fake-ui-for-media-stream",
          "--disable-background-timer-throttling",
          "--disable-renderer-backgrounding",
        ],
        headless: false,
      });
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(
    `Could not launch a Playwright browser. Run "pnpm exec playwright install chromium". ${lastError?.message ?? ""}`,
  );
}

async function createVoiceover() {
  if (process.env.OPENAI_API_KEY) {
    try {
      await createOpenAIVoiceover(voiceoverPath);
      return voiceoverPath;
    } catch (error) {
      console.warn(
        `OpenAI voiceover failed, falling back to Windows speech: ${error.message}`,
      );
    }
  }

  await createWindowsVoiceover(fallbackVoiceoverPath);
  return fallbackVoiceoverPath;
}

async function createOpenAIVoiceover(outputPath) {
  const models = [
    process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
    "tts-1",
  ];
  let lastError = null;

  for (const model of [...new Set(models)]) {
    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      body: JSON.stringify({
        input: voiceoverText,
        model,
        response_format: "mp3",
        voice: process.env.OPENAI_TTS_VOICE || "alloy",
      }),
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      method: "POST",
    });

    if (response.ok) {
      const audio = Buffer.from(await response.arrayBuffer());
      writeFileSync(outputPath, audio);
      return;
    }

    lastError = new Error(await response.text());
  }

  throw lastError ?? new Error("OpenAI voiceover request failed.");
}

async function createWindowsVoiceover(outputPath) {
  const psPath = join(outputDir, `${outputName}-voiceover.ps1`);
  const escapedText = voiceoverText.replace(/'/g, "''");
  const escapedOutput = outputPath.replace(/'/g, "''");

  writeFileSync(
    psPath,
    [
      "$voice = New-Object -ComObject SAPI.SpVoice",
      "$stream = New-Object -ComObject SAPI.SpFileStream",
      `$stream.Open('${escapedOutput}', 3, $false)`,
      "$voice.AudioOutputStream = $stream",
      "$voice.Rate = -1",
      "$voice.Volume = 100",
      `$voice.Speak('${escapedText}') | Out-Null`,
      "$stream.Close()",
    ].join("\n"),
  );

  await run("powershell", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    psPath,
  ]);
}

async function muxAudioVideo(videoPath, audioPath, outputPath) {
  if (!ffmpegPath || !existsSync(ffmpegPath)) {
    throw new Error("ffmpeg-static did not install a usable ffmpeg binary.");
  }

  await run(ffmpegPath, [
    "-y",
    "-i",
    videoPath,
    "-i",
    audioPath,
    "-t",
    "60",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "aac",
    "-movflags",
    "+faststart",
    outputPath,
  ]);
}

function startNextServer(targetUrl) {
  const parsed = new URL(targetUrl);
  const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  const child = spawn(
    pnpm,
    [
      "exec",
      "next",
      "start",
      "--hostname",
      parsed.hostname,
      "--port",
      parsed.port || "3000",
    ],
    {
      cwd: rootDir,
      stdio: "inherit",
      windowsHide: true,
    },
  );

  return child;
}

async function isUrlReady(targetUrl) {
  try {
    const response = await fetch(targetUrl, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForUrl(targetUrl, timeoutMs) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    if (await isUrlReady(targetUrl)) return;
    await sleep(500);
  }
  throw new Error(`Timed out waiting for ${targetUrl}`);
}

function waitForConsole(page, text, timeoutMs) {
  return new Promise((resolve) => {
    const timeout = setTimeout(resolve, timeoutMs);
    page.on("console", (message) => {
      if (!message.text().includes(text)) return;
      clearTimeout(timeout);
      resolve();
    });
  });
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: rootDir,
      shell: false,
      stdio: "inherit",
      windowsHide: true,
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

function loadDotEnv() {
  const envPath = join(rootDir, ".env");
  if (!existsSync(envPath)) return;

  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index === -1) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value.replace(/^['"]|['"]$/g, "");
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
