"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useReactor, type ReactorStatus } from "@reactor-team/js-sdk";
import {
  LingbotProvider,
  useLingbot,
  useLingbotImageAccepted,
  useLingbotMessage,
  useLingbotState,
  type FileRef,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import { CommandError } from "./components/CommandError";
import { MovementControls } from "./components/MovementControls";
import {
  INITIAL_SCENE_ID,
  SCENE_BY_ID,
  type Outcome,
  type Scene,
  type SceneId,
} from "./lib/scenes";
import {
  findTurn,
  SCENARIOS,
  type Scenario,
  type DialogueChoice,
} from "./lib/scenarios";
import { fetchReactorToken } from "./lib/reactor-client";
import { DebugPanel } from "../components/DebugPanel";
import { DialogueChoices } from "../components/DialogueChoices";
import { SceneView } from "../components/SceneView";

const SEED_IMAGE_VERSION = "real-photo-seed-v1";
const SEED_MAX_BYTES = 100 * 1024;
const IMAGE_ACCEPT_TIMEOUT_MS = 10_000;
const SEED_ATTEMPT_SIZES = [512, 256] as const;
const JPEG_QUALITY_STEPS = [0.82, 0.72, 0.62, 0.52, 0.42, 0.35, 0.28] as const;
const PROMPT_THROTTLE_MS = 450;
const MAX_CONNECT_RETRIES = 3;
const RECOVERABLE_REACTOR_ERROR =
  /failed to fetch|failed to send sdp offer|session is closed|timed out waiting|transport connection failed/i;
const seedBlobCache = new Map<string, Blob>();

type PendingScene = {
  label: string;
  sceneId: SceneId;
};

type QueuedTask<T = unknown> = {
  label: string;
  reject: (error: Error) => void;
  resolve: (value: T) => void;
  run: () => Promise<T>;
};

type ImageAcceptedWait = {
  label: string;
  reject: (error: Error) => void;
  resolve: () => void;
  timeoutId: number;
};

type ScenarioResult = {
  color: "green" | "red";
  outcome: Outcome;
  text: string;
};

type ScenarioPhase = "waiting" | "responded" | "resolved";

type ReactorTokens = {
  lingbot: string;
};

type BureaucracySequenceStep = {
  label: string;
  prompt: string;
  duration: number;
};

const START_PROMPT =
  "Indian government clerk at wooden desk, office, realistic";
const APPROVED_PROMPT =
  "government clerk stamping paper, approved, smiling, desk, realistic";
const REJECTED_PROMPT =
  "government clerk shaking head, rejecting papers, frustrated, desk, realistic";

const BUREAUCRACY_SEQUENCES: Partial<
  Record<Scenario["id"], Partial<Record<Outcome, BureaucracySequenceStep[]>>>
> = {
  "ration-card": {
    approved: [
      {
        label: "दस्तावेज़ जाँच...",
        prompt: "clerk examining documents carefully desk office realistic",
        duration: 2500,
      },
      {
        label: "रजिस्टर में नाम...",
        prompt: "clerk writing in government register book pen realistic",
        duration: 2500,
      },
      {
        label: "स्टाम्प लग रही है...",
        prompt: "clerk pressing rubber stamp hard on paper ink seal realistic",
        duration: 2000,
      },
      {
        label: "दस्तखत...",
        prompt: "clerk signing document pen serious official realistic",
        duration: 2000,
      },
      {
        label: "✓ काम हो गया!",
        prompt: "clerk sliding approved receipt across desk smiling realistic",
        duration: 2500,
      },
    ],
    rejected: [
      {
        label: "दस्तावेज़ जाँच...",
        prompt: "clerk examining documents frowning missing papers realistic",
        duration: 2500,
      },
      {
        label: "कागज़ अधूरे हैं...",
        prompt: "clerk shaking head pointing at empty desk frustrated realistic",
        duration: 2500,
      },
      {
        label: "✗ अस्वीकृत",
        prompt: "clerk stamping REJECTED red ink pushing papers back realistic",
        duration: 2500,
      },
    ],
  },
};

export function LingbotApp() {
  const [tokens, setTokens] = useState<ReactorTokens | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchReactorToken("lingbot")
      .then((lingbot) => {
        if (!cancelled) setTokens({ lingbot });
      })
      .catch((error) => {
        if (!cancelled) {
          const message =
            error instanceof Error ? error.message : "Reactor token failed";
          setTokenError(message);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!tokens) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f3eee3] p-6 text-[#251c18]">
        <div className="w-full max-w-md border border-[#d2c5af] bg-[#fffaf0] p-5 shadow-[0_20px_80px_rgba(47,31,16,0.18)]">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8c6d47]">
            Reactor auth
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {tokenError ? "Token failed" : "Preparing Reactor"}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#6c5941]">
            {tokenError ??
              "Minting the LingBot JWT before the world is mounted."}
          </p>
        </div>
      </main>
    );
  }

  return (
    <LingbotProvider key={tokens.lingbot} jwtToken={tokens.lingbot}>
      <KataarWorld />
    </LingbotProvider>
  );
}

function KataarWorld() {
  const {
    status,
    lastError,
    connect,
    disconnect,
    uploadFile,
    sendCommand,
  } = useLingbot();
  const reactor = useReactor((state) => state.internal.reactor);
  const [snapshot, setSnapshot] = useState<LingbotStateMessage | null>(null);
  const [currentSceneId, setCurrentSceneId] =
    useState<SceneId>(INITIAL_SCENE_ID);
  const [busy, setBusy] = useState<string | null>(null);
  const [pendingScene, setPendingScene] = useState<PendingScene | null>(null);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [turnId, setTurnId] = useState("turn-1");
  const [approvedCount, setApprovedCount] = useState(0);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [scenarioPhase, setScenarioPhase] =
    useState<ScenarioPhase>("waiting");
  const [finalVisible, setFinalVisible] = useState(false);
  const [actionLabel, setActionLabel] = useState<string | null>(null);
  const [actionLabelVisible, setActionLabelVisible] = useState(false);
  const [queuedTaskCount, setQueuedTaskCount] = useState(0);

  const imageReadyRef = useRef<ImageAcceptedWait | null>(null);
  const uploadedImagesRef = useRef<Record<string, FileRef>>({});
  const autoStartRef = useRef(false);
  const connectRetryCountRef = useRef(0);
  const pendingConnectStartedRef = useRef(false);
  const sceneRetryCountRef = useRef<Partial<Record<SceneId, number>>>({});
  const desiredSceneIdRef = useRef<SceneId>(INITIAL_SCENE_ID);
  const flushInProgressRef = useRef(false);
  const hasConnectedRef = useRef(false);
  const lastPromptSentAtRef = useRef(0);
  const manualDisconnectRef = useRef(false);
  const normalQueueRef = useRef<QueuedTask[]>([]);
  const priorityQueueRef = useRef<QueuedTask[]>([]);
  const priorityRestoreRef = useRef(false);
  const reconnectInProgressRef = useRef(false);
  const reconnectTimerRef = useRef<number | null>(null);
  const actionLabelTimerRef = useRef<number | null>(null);
  const statusRef = useRef(status);

  const waitForReady = useCallback(() => {
    return new Promise<void>((resolve) => {
      if (statusRef.current === "ready") {
        console.log("[Kataar] waitForReady immediate resolve");
        resolve();
        return;
      }

      console.log("[Kataar] waitForReady listening", {
        status: statusRef.current,
      });
      const handler = (nextStatus: ReactorStatus) => {
        if (nextStatus !== "ready") return;
        reactor.off("statusChanged", handler);
        console.log("[Kataar] waitForReady resolved");
        resolve();
      };
      reactor.on("statusChanged", handler);
    });
  }, [reactor]);

  useEffect(() => {
    return () => {
      if (actionLabelTimerRef.current !== null) {
        window.clearTimeout(actionLabelTimerRef.current);
        actionLabelTimerRef.current = null;
      }
    };
  }, []);

  const showActionLabel = useCallback((text: string) => {
    if (actionLabelTimerRef.current !== null) {
      window.clearTimeout(actionLabelTimerRef.current);
    }

    setActionLabel(text);
    setActionLabelVisible(true);
    actionLabelTimerRef.current = window.setTimeout(() => {
      setActionLabelVisible(false);
      actionLabelTimerRef.current = null;
    }, 1800);
  }, []);

  const playSequence = useCallback(
    async (steps: BureaucracySequenceStep[], label: string) => {
      for (const [index, step] of steps.entries()) {
        console.log("Playing step", index, step.label);
        showActionLabel(step.label);
        try {
          await sendCommand("set_prompt", { prompt: step.prompt });
        } catch (error) {
          const message =
            error instanceof Error
              ? error.message
              : "Sequence prompt failed";
          console.log("Prompt error:", message);
          console.error("[Kataar] sequence prompt failed", {
            label,
            message,
            step: index + 1,
          });
        }
        await sleep(step.duration);
        console.log("Step", index, "done. Moving to next.");
      }
      console.log("Sequence complete.");
    },
    [sendCommand, showActionLabel],
  );

  useEffect(() => {
    void compressSeedImage(SCENE_BY_ID[INITIAL_SCENE_ID], 512).catch((error) =>
      console.error("[Kataar] initial seed preload failed", error),
    );
  }, []);

  const refreshQueuedTaskCount = useCallback(() => {
    setQueuedTaskCount(
      normalQueueRef.current.length + priorityQueueRef.current.length,
    );
  }, []);

  const flushCommandQueue = useCallback(
    async (priorityOnly = false) => {
      if (flushInProgressRef.current) return;
      if (statusRef.current !== "ready") {
        console.log("[Kataar] command queue waiting for ready", {
          status: statusRef.current,
        });
        return;
      }

      flushInProgressRef.current = true;
      try {
        while (statusRef.current === "ready") {
          const task =
            priorityQueueRef.current.shift() ??
            (!priorityOnly && !priorityRestoreRef.current
              ? normalQueueRef.current.shift()
              : undefined);

          refreshQueuedTaskCount();
          if (!task) break;

          console.log("[Kataar] command queue executing", {
            label: task.label,
            priorityOnly,
            remaining:
              normalQueueRef.current.length + priorityQueueRef.current.length,
          });

          try {
            const value = await task.run();
            task.resolve(value);
            console.log("[Kataar] command queue completed", {
              label: task.label,
            });
            await sleep(100);
          } catch (error) {
            const message =
              error instanceof Error ? error.message : String(error);
            console.error("[Kataar] command queue failed", {
              label: task.label,
              message,
            });
            task.reject(error instanceof Error ? error : new Error(message));
          }
        }
      } finally {
        flushInProgressRef.current = false;
        refreshQueuedTaskCount();
      }
    },
    [refreshQueuedTaskCount],
  );

  const queueReadyTask = useCallback(
    <T,>(
      label: string,
      run: () => Promise<T>,
      options: { priority?: boolean } = {},
    ) => {
      return new Promise<T>((resolve, reject) => {
        const task: QueuedTask<T> = { label, reject, resolve, run };
        if (options.priority) {
          priorityQueueRef.current.push(task as QueuedTask);
        } else {
          normalQueueRef.current.push(task as QueuedTask);
        }

        console.log("[Kataar] command queued", {
          label,
          priority: options.priority === true,
          status: statusRef.current,
        });
        refreshQueuedTaskCount();

        if (statusRef.current === "ready") {
          void flushCommandQueue(priorityRestoreRef.current);
        }
      });
    },
    [flushCommandQueue, refreshQueuedTaskCount],
  );

  const queueModelCommand = useCallback(
    (
      command: string,
      data: Record<string, unknown>,
      options: { priority?: boolean } = {},
    ) => {
      return queueReadyTask(
        `command:${command}`,
        async () => {
          await waitForReady();

          if (command === "set_prompt") {
            const elapsed = Date.now() - lastPromptSentAtRef.current;
            const waitMs = Math.max(0, PROMPT_THROTTLE_MS - elapsed);
            if (waitMs > 0) {
              console.log("[Kataar] throttling prompt update", { waitMs });
              await sleep(waitMs);
            }
            lastPromptSentAtRef.current = Date.now();
          }

          console.log("[Kataar] sending model command", { command, data });
          await sendCommand(command, data);
          console.log("[Kataar] model command sent", { command });
        },
        options,
      );
    },
    [queueReadyTask, sendCommand, waitForReady],
  );

  const queueUploadFile = useCallback(
    (file: Blob, name: string, options: { priority?: boolean } = {}) => {
      return queueReadyTask(
        `upload:${name}`,
        async () => {
          await waitForReady();
          console.log("[Kataar] uploading file through queue", {
            name,
            size: file.size,
            type: file.type,
          });
          return uploadFile(file, { name });
        },
        options,
      );
    },
    [queueReadyTask, uploadFile, waitForReady],
  );

  useLingbotState((msg) => setSnapshot(msg));

  useLingbotMessage((msg) => {
    if (msg.type === "chunk_complete") return;
    console.log("[Kataar] LingBot message", msg.type, msg);
  });

  useLingbotImageAccepted((msg) => {
    console.log("[Kataar] seed image accepted", {
      height: msg.height,
      width: msg.width,
    });
    const pending = imageReadyRef.current;
    if (!pending) return;
    window.clearTimeout(pending.timeoutId);
    imageReadyRef.current = null;
    pending.resolve();
  });

  useEffect(() => {
    statusRef.current = status;
      if (status !== "ready") {
        setSnapshot(null);
        autoStartRef.current = false;
      if (imageReadyRef.current) {
        window.clearTimeout(imageReadyRef.current.timeoutId);
        imageReadyRef.current.reject(
          new Error("LingBot disconnected before accepting seed image"),
        );
        imageReadyRef.current = null;
      }
      uploadedImagesRef.current = {};
    }
  }, [status]);

  const cancelImageAcceptedWait = useCallback((message: string) => {
    const pending = imageReadyRef.current;
    if (!pending) return;
    console.warn("[Kataar] cancelling seed image wait", {
      label: pending.label,
      reason: message,
    });
    window.clearTimeout(pending.timeoutId);
    imageReadyRef.current = null;
    pending.reject(new Error(message));
  }, []);

  const waitForImageAccepted = useCallback(
    (label: string) => {
      cancelImageAcceptedWait("Superseded by a new seed image wait");
      console.log("[Kataar] waiting for seed image acceptance", {
        label,
        timeoutMs: IMAGE_ACCEPT_TIMEOUT_MS,
      });

      return new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          const pending = imageReadyRef.current;
          if (pending?.label !== label) return;
          imageReadyRef.current = null;
          reject(
            new Error("Timed out waiting for LingBot to accept seed image"),
          );
        }, IMAGE_ACCEPT_TIMEOUT_MS);

        imageReadyRef.current = {
          label,
          reject,
          resolve,
          timeoutId: timeout,
        };
      });
    },
    [cancelImageAcceptedWait],
  );

  const uploadSceneImage = useCallback(
    async (
      scene: Scene,
      maxSide: number,
      options: { priority?: boolean } = {},
    ) => {
      const cacheKey = `${scene.id}:${maxSide}`;
      const cached = uploadedImagesRef.current[cacheKey];
      if (cached) return cached;

      const blob = await compressSeedImage(scene, maxSide);
      console.log("[Kataar] uploading compressed seed image", {
        maxSide,
        sceneId: scene.id,
        sizeBytes: blob.size,
        type: blob.type,
      });
      const ref = await queueUploadFile(
        blob,
        `${scene.id}-${maxSide}.jpg`,
        options,
      );
      uploadedImagesRef.current[cacheKey] = ref;
      console.log("[Kataar] seed image upload complete", {
        maxSide,
        sceneId: scene.id,
      });
      return ref;
    },
    [queueUploadFile],
  );

  const loadScene = useCallback(
    async (
      sceneId: SceneId,
      label = "Loading scene",
      options: { priority?: boolean } = {},
    ) => {
      const scene = SCENE_BY_ID[sceneId];
      desiredSceneIdRef.current = sceneId;
      setCurrentSceneId(sceneId);

      if (statusRef.current !== "ready") {
        setPendingScene({ label, sceneId });
        console.log("[Kataar] scene load queued until ready", {
          label,
          sceneId,
          status: statusRef.current,
        });
        return;
      }

      setBusy(label);
      setRuntimeError(null);

      try {
        const imageBlob = await compressSeedImage(scene, 512);
        console.log("[Kataar] uploading seed image before start", {
          sceneId,
          sizeBytes: imageBlob.size,
          type: imageBlob.type,
        });
        const ref = await uploadFile(imageBlob, {
          name: `${scene.id}-512.jpg`,
        });
        const imageReady = waitForImageAccepted(`${scene.id}:512`);

        console.log("[Kataar] sending set_image before start", { sceneId });
        await sendCommand("set_image", { image: ref });

        console.log("[Kataar] waiting for image_accepted before start", {
          sceneId,
        });
        await imageReady;

        console.log("[Kataar] image_accepted received", { sceneId });
        await sendCommand("set_prompt", {
          prompt: START_PROMPT,
        });
        await sendCommand("start", {});
        console.log("[Kataar] scene started", { sceneId });
      } catch (error) {
        console.error("Start failed:", error);
        cancelImageAcceptedWait("Start fallback running");
        try {
          await sendCommand("set_prompt", {
            prompt: START_PROMPT,
          });
          await sendCommand("start", {});
          console.log("[Kataar] fallback scene started", { sceneId });
        } catch (fallbackError) {
          const message =
            fallbackError instanceof Error
              ? fallbackError.message
              : "LingBot scene start failed";
          setRuntimeError(message);
        }
      } finally {
        setBusy(null);
      }
    },
    [
      cancelImageAcceptedWait,
      sendCommand,
      uploadFile,
      waitForImageAccepted,
    ],
  );

  const connectWithFreshToken = useCallback(
    async (label: string) => {
      if (pendingConnectStartedRef.current) {
        console.log("[Kataar] connect skipped; connect already pending", {
          label,
          status: statusRef.current,
        });
        return;
      }

      if (statusRef.current !== "disconnected") {
        console.log("[Kataar] connect skipped; status is not disconnected", {
          label,
          status: statusRef.current,
        });
        return;
      }

      setBusy(label);
      setRuntimeError(null);
      pendingConnectStartedRef.current = true;
      try {
        console.log("[Kataar] fetching fresh token before connect", { label });
        const token = await fetchReactorToken("lingbot");
        console.log("[Kataar] connecting with fresh token", { label });
        await connect(token);
      } catch (error) {
        pendingConnectStartedRef.current = false;
        setBusy(null);
        throw error;
      }
    },
    [connect],
  );

  useEffect(() => {
    if (status !== "disconnected") return;
    if (manualDisconnectRef.current || hasConnectedRef.current) return;
    if (pendingConnectStartedRef.current) return;

    let cancelled = false;
    void (async () => {
      for (let attempt = 1; attempt <= MAX_CONNECT_RETRIES; attempt += 1) {
        if (cancelled || statusRef.current !== "disconnected") return;
        try {
          console.log("[Kataar] auto LingBot connect attempt", { attempt });
          connectRetryCountRef.current = attempt;
          await connectWithFreshToken("Connecting LingBot...");
          console.log("[Kataar] auto LingBot connect resolved", { attempt });
          return;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "LingBot connect failed";
          console.error("[Kataar] auto LingBot connect failed", {
            attempt,
            message,
          });
          setRuntimeError(message);

          const shouldRetry =
            attempt < MAX_CONNECT_RETRIES &&
            RECOVERABLE_REACTOR_ERROR.test(message);
          if (!shouldRetry) return;
          setBusy("Retrying LingBot...");
          await sleep(1200);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [connectWithFreshToken, status]);

  const restoreSceneAfterReady = useCallback(
    async (label: string) => {
      if (statusRef.current !== "ready") return;
      if (priorityRestoreRef.current) return;

      priorityRestoreRef.current = true;
      try {
        uploadedImagesRef.current = {};
        setPendingScene(null);
        await loadScene(desiredSceneIdRef.current, label, { priority: true });
      } finally {
        priorityRestoreRef.current = false;
        reconnectInProgressRef.current = false;
        setBusy(null);
        void flushCommandQueue(false);
      }
    },
    [flushCommandQueue, loadScene],
  );

  const handleStatusChanged = useCallback(
    (nextStatus: ReactorStatus) => {
      statusRef.current = nextStatus;
      console.log("[Kataar] reactor.on statusChanged", {
        queued:
          normalQueueRef.current.length + priorityQueueRef.current.length,
        status: nextStatus,
      });

      if (nextStatus === "ready") {
        hasConnectedRef.current = true;
        connectRetryCountRef.current = 0;
        pendingConnectStartedRef.current = false;
        setBusy(null);
        setRuntimeError(null);
        void (async () => {
          await restoreSceneAfterReady("Restoring scene");
        })();
        return;
      }

      if (nextStatus !== "disconnected") return;

      if (manualDisconnectRef.current) {
        console.log("[Kataar] manual disconnect observed; reconnect suppressed");
        manualDisconnectRef.current = false;
        reconnectInProgressRef.current = false;
        return;
      }

      if (!hasConnectedRef.current || reconnectInProgressRef.current) return;

      reconnectInProgressRef.current = true;
      setBusy("Reconnecting...");
      console.warn("[Kataar] unexpected disconnect; reconnecting in 1.5s");
      reconnectTimerRef.current = window.setTimeout(() => {
        reconnectTimerRef.current = null;
        void connectWithFreshToken("Reconnecting...").catch((error) => {
          const message =
            error instanceof Error ? error.message : "Reactor reconnect failed";
          reconnectInProgressRef.current = false;
          setRuntimeError(message);
          setBusy(null);
        });
      }, 1500);
    },
    [connectWithFreshToken, restoreSceneAfterReady],
  );

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (manualDisconnectRef.current) return;
      if (!hasConnectedRef.current) return;
      if (statusRef.current !== "disconnected") return;
      if (pendingConnectStartedRef.current) return;

      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      reconnectInProgressRef.current = true;
      console.warn("[Kataar] reconnect watchdog firing");
      void connectWithFreshToken("Reconnecting...").catch((error) => {
        const message =
          error instanceof Error ? error.message : "Reactor reconnect failed";
        reconnectInProgressRef.current = false;
        setRuntimeError(message);
        setBusy(null);
      });
    }, 2500);

    return () => window.clearInterval(intervalId);
  }, [connectWithFreshToken]);

  useEffect(() => {
    reactor.on("statusChanged", handleStatusChanged);
    return () => {
      reactor.off("statusChanged", handleStatusChanged);
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };
  }, [handleStatusChanged, reactor]);

  const requestScene = useCallback(
    async (sceneId: SceneId, label: string) => {
      desiredSceneIdRef.current = sceneId;
      setCurrentSceneId(sceneId);
      setRuntimeError(null);
      connectRetryCountRef.current = 0;
      sceneRetryCountRef.current[sceneId] = 0;
      uploadedImagesRef.current = {};

      if (statusRef.current === "ready") {
        console.log("[Kataar] restaging scene in current LingBot session", {
          label,
          sceneId,
        });
        await loadScene(sceneId, label);
        return;
      }

      setPendingScene({ sceneId, label });

      console.log("[Kataar] queued scene until Reactor is ready", {
        label,
        sceneId,
        status: statusRef.current,
      });
    },
    [loadScene],
  );

  const handleDialogueChoice = useCallback(
    async (choice: DialogueChoice) => {
      if (scenarioPhase !== "waiting") {
        console.warn("[Kataar] ignored dialogue click outside waiting phase", {
          choiceId: choice.id,
          scenarioPhase,
        });
        return;
      }

      setScenarioPhase("responded");
      setResult(null);
      setFinalVisible(false);
      const scenario = SCENARIOS[scenarioIndex];

      const mappedOutcome = choice.outcome;

      if (!mappedOutcome && choice.nextTurnId) {
        setTurnId(choice.nextTurnId);
        setScenarioPhase("waiting");
        return;
      }

      if (!mappedOutcome) {
        setScenarioPhase("waiting");
        return;
      }

      const sceneId =
        mappedOutcome === "approved"
          ? scenario.approvedSceneId
          : scenario.rejectedSceneId;
      const prompt =
        mappedOutcome === "approved" ? APPROVED_PROMPT : REJECTED_PROMPT;

      try {
        await sendCommand("set_prompt", { prompt });
      } catch (error) {
        console.error("[Kataar] result prompt failed", error);
      }

      setCurrentSceneId(sceneId);

      if (mappedOutcome === "approved") {
        setApprovedCount((count) => count + 1);
      }

      setResult({
        color: mappedOutcome === "approved" ? "green" : "red",
        outcome: mappedOutcome,
        text:
          mappedOutcome === "approved"
            ? "✓ Application Approved!"
            : "✗ Bring your Ration Card",
      });
      setScenarioPhase("waiting");
    },
    [
      scenarioIndex,
      scenarioPhase,
      sendCommand,
    ],
  );

  const scenario = SCENARIOS[scenarioIndex];
  const currentTurn = findTurn(scenario, turnId);
  const currentScene = SCENE_BY_ID[currentSceneId];
  const errorMessage = runtimeError ?? lastError?.message ?? null;
  const displayBusy =
    busy ??
    (pendingScene ? `Waiting for Reactor: ${pendingScene.label}` : null);
  const exploreBusy =
    status !== "ready"
      ? "Connecting Explore..."
      : snapshot?.started
        ? null
        : displayBusy ?? "Preparing Explore...";

  const selectScenario = useCallback(async (nextIndex: number) => {
    const nextScenario = SCENARIOS[nextIndex];
    if (!nextScenario) return;

    setResult(null);
    setFinalVisible(false);
    setActionLabelVisible(false);
    setScenarioPhase("waiting");
    setScenarioIndex(nextIndex);
    setTurnId("turn-1");
    await requestScene(nextScenario.neutralSceneId, nextScenario.title);
  }, [requestScene]);

  const connectLive = useCallback(async () => {
    console.log("[Kataar] manual Reactor connect requested", {
      status: statusRef.current,
    });
    try {
      manualDisconnectRef.current = false;
      await connectWithFreshToken("Connecting...");
      console.log("[Kataar] manual Reactor connect resolved");
    } catch (error) {
      console.error("[Kataar] manual Reactor connect failed", error);
      throw error;
    }
  }, [connectWithFreshToken]);

  const disconnectLive = useCallback(async () => {
    manualDisconnectRef.current = true;
    reconnectInProgressRef.current = false;
    if (reconnectTimerRef.current) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    normalQueueRef.current = [];
    priorityQueueRef.current = [];
    refreshQueuedTaskCount();
    await disconnect(false);
  }, [disconnect, refreshQueuedTaskCount]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-[#251c18]">
      <SceneView
        actionLabel={actionLabel}
        actionLabelVisible={actionLabelVisible}
        busy={exploreBusy}
        currentScene={currentScene}
        error={errorMessage}
        finalResult={
          finalVisible
            ? {
                approvedCount,
                totalCount: SCENARIOS.length,
              }
            : null
        }
        scenarioTitle={scenario.title}
        snapshot={snapshot}
        lingbotStatus={status}
      />

      {result && (
        <div
          className="pointer-events-none absolute bottom-[100px] left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/80 px-8 py-3 text-2xl font-bold"
          id="result"
          style={{ color: result.color }}
        >
          {result.text}
        </div>
      )}

      <aside className="absolute bottom-3 left-3 right-3 z-30 flex max-h-[46vh] flex-col gap-3 overflow-y-auto rounded border border-white/20 bg-[#fffaf0]/92 p-3 shadow-[0_18px_60px_rgba(0,0,0,0.35)] backdrop-blur md:bottom-4 md:left-auto md:right-4 md:top-4 md:w-[370px] md:max-h-[calc(100vh-2rem)] md:p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Kataar</h1>
            <p className="text-xs uppercase tracking-[0.18em] text-[#8c6d47]">
              Counter workflow
            </p>
          </div>
          <span className="rounded border border-[#d2c5af] bg-white px-2 py-1 text-xs font-medium text-[#6c5941]">
            Live
          </span>
        </div>

        <label className="grid gap-1 text-sm font-semibold text-[#3d2c20]">
          Choose office
          <select
            className="rounded border border-[#c9b99d] bg-white px-3 py-2 text-sm font-medium text-[#251c18] outline-none transition focus:border-[#9f2f26] focus:ring-2 focus:ring-[#9f2f26]/20 disabled:opacity-60"
            disabled={scenarioPhase === "responded"}
            onChange={(event) => {
              void selectScenario(Number(event.target.value));
            }}
            value={scenarioIndex}
          >
            {SCENARIOS.map((item, index) => (
              <option key={item.id} value={index}>
                {item.title}
              </option>
            ))}
          </select>
        </label>

        <CommandError />
        <DialogueChoices
          busy={displayBusy}
          choices={currentTurn.choices}
          disabled={scenarioPhase !== "waiting" || finalVisible}
          onChoose={handleDialogueChoice}
        />
        <MovementControls />
        <DebugPanel
          busy={displayBusy}
          currentScene={currentScene}
          snapshot={snapshot}
          status={status}
        />
      </aside>
    </main>
  );
}

async function compressSeedImage(scene: Scene, requestedMaxSide: number) {
  const cacheKey = `${scene.id}:${requestedMaxSide}`;
  const cached = seedBlobCache.get(cacheKey);
  if (cached) {
    console.log("[Kataar] using cached compressed seed image", {
      requestedMaxSide,
      sceneId: scene.id,
      sizeBytes: cached.size,
    });
    return cached;
  }

  console.log("[Kataar] fetching seed image", {
    requestedMaxSide,
    sceneId: scene.id,
    url: scene.imageUrl,
  });

  const response = await fetch(`${scene.imageUrl}?v=${SEED_IMAGE_VERSION}`, {
    cache: "reload",
  });
  if (!response.ok) {
    throw new Error(`Could not load seed image ${scene.imageUrl}`);
  }

  const sourceBlob = await response.blob();
  console.log("[Kataar] seed image fetched", {
    originalSizeBytes: sourceBlob.size,
    requestedMaxSide,
    sceneId: scene.id,
    type: sourceBlob.type,
  });

  const firstPass = await renderCompressedJpeg(sourceBlob, requestedMaxSide);
  if (firstPass.size <= SEED_MAX_BYTES) {
    seedBlobCache.set(cacheKey, firstPass);
    return firstPass;
  }

  if (requestedMaxSide > 256) {
    console.warn("[Kataar] compressed seed exceeds budget; shrinking to 256", {
      requestedMaxSide,
      sceneId: scene.id,
      sizeBytes: firstPass.size,
    });
    const smaller = await renderCompressedJpeg(sourceBlob, 256);
    if (smaller.size <= SEED_MAX_BYTES) {
      seedBlobCache.set(cacheKey, smaller);
      seedBlobCache.set(`${scene.id}:256`, smaller);
      return smaller;
    }

    throw new Error(
      `Compressed seed image is still over 100KB at 256px (${smaller.size} bytes)`,
    );
  }

  throw new Error(
    `Compressed seed image is still over 100KB (${firstPass.size} bytes)`,
  );
}

async function renderCompressedJpeg(sourceBlob: Blob, maxSide: number) {
  const { image, release } = await loadImage(sourceBlob);

  try {
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
    if (!sourceWidth || !sourceHeight) {
      throw new Error("Seed image decoded without dimensions");
    }

    const scale = Math.min(1, maxSide / Math.max(sourceWidth, sourceHeight));
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Could not create canvas context for seed compression");
    }

    context.fillStyle = "#f3eee3";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    let smallest: Blob | null = null;
    for (const quality of JPEG_QUALITY_STEPS) {
      const blob = await canvasToBlob(canvas, "image/jpeg", quality);
      console.log("[Kataar] compressed seed candidate", {
        height,
        maxSide,
        quality,
        sizeBytes: blob.size,
        width,
      });

      if (!smallest || blob.size < smallest.size) {
        smallest = blob;
      }

      if (blob.size <= SEED_MAX_BYTES) {
        return blob;
      }
    }

    if (!smallest) {
      throw new Error("Seed image compression produced no JPEG output");
    }
    return smallest;
  } finally {
    release();
  }
}

async function loadImage(blob: Blob) {
  const objectUrl = URL.createObjectURL(blob);
  const image = new Image();
  image.decoding = "async";

  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not decode seed image"));
      image.src = objectUrl;
    });

    return {
      image,
      release: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas failed to encode seed image"));
          return;
        }
        resolve(blob);
      },
      type,
      quality,
    );
  });
}

const sleep = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));
