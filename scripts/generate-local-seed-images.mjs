import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "images");
const width = 1536;
const height = 864;

await fs.mkdir(outDir, { recursive: true });

function person(x, y, scale = 1, color = "#5f4638") {
  return `
    <circle cx="${x}" cy="${y - 34 * scale}" r="${13 * scale}" fill="#7b5844"/>
    <path d="M ${x - 18 * scale} ${y - 15 * scale} Q ${x} ${y - 34 * scale} ${x + 18 * scale} ${y - 15 * scale} L ${x + 24 * scale} ${y + 42 * scale} L ${x - 24 * scale} ${y + 42 * scale} Z" fill="${color}"/>
    <path d="M ${x - 9 * scale} ${y + 42 * scale} L ${x - 20 * scale} ${y + 82 * scale}" stroke="#2f2520" stroke-width="${7 * scale}" stroke-linecap="round"/>
    <path d="M ${x + 9 * scale} ${y + 42 * scale} L ${x + 20 * scale} ${y + 82 * scale}" stroke="#2f2520" stroke-width="${7 * scale}" stroke-linecap="round"/>
  `;
}

function files(x, y, scale = 1) {
  return `
    <rect x="${x}" y="${y}" width="${120 * scale}" height="${20 * scale}" rx="3" fill="#cbb899"/>
    <rect x="${x + 8 * scale}" y="${y - 17 * scale}" width="${120 * scale}" height="${20 * scale}" rx="3" fill="#e3d2ad"/>
    <rect x="${x - 5 * scale}" y="${y - 34 * scale}" width="${132 * scale}" height="${20 * scale}" rx="3" fill="#b99668"/>
  `;
}

function clerkFace(expression = "neutral") {
  const mouth =
    expression === "smile"
      ? '<path d="M708 423 Q768 468 828 423" stroke="#3b2821" stroke-width="10" fill="none"/>'
      : expression === "reject"
        ? '<path d="M708 432 Q768 405 828 432" stroke="#2f221d" stroke-width="9" fill="none"/>'
        : '<path d="M704 420 Q768 440 832 420" stroke="#3b2821" stroke-width="8" fill="none" opacity=".45"/>';

  return `
    <ellipse cx="768" cy="452" rx="202" ry="236" fill="#241d1a"/>
    <circle cx="768" cy="388" r="118" fill="#76523f"/>
    <path d="M682 350 C718 280 822 278 860 350 C820 314 722 318 682 350" fill="#201a18"/>
    <circle cx="724" cy="385" r="8" fill="#241b18"/>
    <circle cx="812" cy="385" r="8" fill="#241b18"/>
    ${mouth}
    <path d="M690 535 C718 492 818 492 846 535 L884 690 L650 690 Z" fill="#77816e"/>
  `;
}

function frame(body) {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f6dfae"/>
          <stop offset="0.6" stop-color="#d6b376"/>
          <stop offset="1" stop-color="#806e55"/>
        </linearGradient>
        <linearGradient id="hall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#56483e"/>
          <stop offset="0.6" stop-color="#342d29"/>
          <stop offset="1" stop-color="#181615"/>
        </linearGradient>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" stitchTiles="stitch"/>
          <feColorMatrix type="saturate" values="0"/>
          <feComponentTransfer><feFuncA type="table" tableValues="0 0.08"/></feComponentTransfer>
        </filter>
        <style>
          .label{font-family:Arial,Helvetica,sans-serif;font-size:28px;font-weight:800;fill:#3d2b1f;letter-spacing:1px}
          .small{font-family:Arial,Helvetica,sans-serif;font-size:17px;font-weight:700;fill:#473526}
        </style>
      </defs>
      ${body}
      <rect width="${width}" height="${height}" filter="url(#grain)" opacity="0.45"/>
    </svg>
  `;
}

const scenes = [
  {
    name: "exterior.png",
    svg: frame(`
      <rect width="1536" height="864" fill="url(#sky)"/>
      <rect y="590" width="1536" height="274" fill="#8a775a"/>
      <rect x="440" y="210" width="590" height="390" rx="4" fill="#d9b34f"/>
      <rect x="680" y="430" width="130" height="170" fill="#513c31"/>
      <rect x="507" y="295" width="115" height="96" fill="#283238"/>
      <rect x="855" y="295" width="115" height="96" fill="#283238"/>
      <path d="M507 325 H622 M537 295 V391 M855 325 H970 M885 295 V391" stroke="#d8cfa8" stroke-width="8"/>
      <rect x="602" y="190" width="275" height="58" rx="4" fill="#f2df9a"/>
      <text class="label" x="740" y="227" text-anchor="middle">PANCHAYAT OFFICE</text>
      <rect x="202" y="490" width="190" height="96" rx="5" fill="#e5d39f"/>
      <text class="small" x="297" y="527" text-anchor="middle">OFFICE HOURS</text>
      <circle cx="1165" cy="312" r="104" fill="#567544"/>
      <circle cx="1235" cy="366" r="86" fill="#496b3f"/>
      <rect x="1190" y="390" width="38" height="230" fill="#5d3f2d"/>
      ${person(1070, 586, 1, "#4d5e63")}${person(1132, 585, 0.94, "#765546")}${person(1192, 586, 0.88, "#5d493e")}${person(1260, 590, 0.86, "#374a3f")}
      <circle cx="1285" cy="712" r="24" fill="#252525"/><circle cx="1395" cy="726" r="24" fill="#252525"/>
      <path d="M1296 708 L1380 678 L1425 716" stroke="#252525" stroke-width="10" fill="none"/>
    `),
  },
  {
    name: "queue.png",
    svg: frame(`
      <rect width="1536" height="864" fill="url(#hall)"/>
      <path d="M120 170 H1416 L1280 760 H255 Z" fill="#453b35" opacity=".75"/>
      <rect x="174" y="212" width="1188" height="26" fill="#d9d0b5" opacity=".72"/>
      <rect x="270" y="308" width="995" height="125" fill="#6d4f37"/>
      <rect x="302" y="310" width="270" height="115" fill="#b7b0a0" opacity=".35"/>
      <rect x="640" y="310" width="270" height="115" fill="#b7b0a0" opacity=".35"/>
      <rect x="1085" y="445" width="190" height="238" fill="#201d1b"/>
      <rect x="1120" y="470" width="120" height="182" fill="#a48d65" opacity=".4"/>
      <ellipse cx="764" cy="220" rx="125" ry="22" fill="#191817" opacity=".45"/>
      ${person(280, 640, 0.96, "#725b4b")}${person(380, 638, 1.02, "#42575c")}${person(490, 643, 0.92, "#5c493f")}${person(610, 640, 1, "#71534d")}${person(730, 642, 0.93, "#3e4f45")}
      <rect x="175" y="742" width="310" height="42" rx="5" fill="#342b25"/>
      ${files(198, 731, 1.35)}${files(360, 724, 1.1)}
    `),
  },
  {
    name: "clerk-neutral.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#342a25"/>
      <rect width="1536" height="330" fill="#5c4d3f"/>
      <rect x="1080" y="86" width="235" height="160" fill="#d4c398"/>
      <text class="small" x="1197" y="130" text-anchor="middle">GOVT SCHEME</text>
      <rect x="885" y="86" width="130" height="154" fill="#efe1bd"/>
      <text class="small" x="950" y="128" text-anchor="middle">JUNE</text>
      ${clerkFace("neutral")}
      <rect x="190" y="610" width="1156" height="190" rx="7" fill="#6e4f34"/>
      ${files(265, 633, 1.65)}${files(1030, 640, 1.35)}
      <rect x="640" y="665" width="260" height="70" rx="5" fill="#d7c59a"/>
      <text class="small" x="770" y="707" text-anchor="middle">RATION CARD FORM</text>
      <rect x="916" y="672" width="94" height="30" rx="4" fill="#7d1e1c"/>
      <rect x="942" y="626" width="43" height="56" rx="8" fill="#38251d"/>
    `),
  },
  {
    name: "clerk-approved.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#4a3a2c"/>
      <rect width="1536" height="330" fill="#6f5a40"/>
      <path d="M980 0 L1536 0 L1235 864 L720 864 Z" fill="#ffd985" opacity=".22"/>
      <rect x="1070" y="94" width="245" height="150" fill="#e4d4aa"/>
      ${clerkFace("smile")}
      <rect x="190" y="610" width="1156" height="190" rx="7" fill="#765334"/>
      <rect x="230" y="650" width="515" height="86" rx="6" fill="#e8d9ae"/>
      <text class="small" x="410" y="692">RENEWED RATION CARD</text>
      <ellipse cx="617" cy="698" rx="66" ry="24" fill="#8e1f1f" opacity=".9"/>
      <text x="617" y="704" text-anchor="middle" font-family="Arial" font-size="18" font-weight="700" fill="#fff1e8">APPROVED</text>
      <rect x="1035" y="675" width="90" height="36" rx="7" fill="#dbbd6a"/>
      <text class="small" x="1080" y="700" text-anchor="middle">TOKEN</text>
      ${files(1130, 650, 1.05)}
    `),
  },
  {
    name: "clerk-rejected.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#2b2825"/>
      <rect width="1536" height="330" fill="#4a413b"/>
      <rect x="1110" y="165" width="220" height="480" fill="#1d1b19"/>
      ${person(1165, 640, 0.72, "#4d5e63")}${person(1224, 640, 0.7, "#765546")}${person(1282, 642, 0.68, "#374a3f")}
      ${clerkFace("reject")}
      <rect x="190" y="610" width="1156" height="190" rx="7" fill="#5d4632"/>
      <rect x="405" y="655" width="380" height="78" rx="6" fill="#d6c49e" transform="rotate(-4 595 694)"/>
      <text class="small" x="552" y="700" transform="rotate(-4 552 700)">UNSTAMPED FORM</text>
      <rect x="850" y="656" width="200" height="48" rx="24" fill="#6e4e3d"/>
      <path d="M1018 680 L1100 648" stroke="#6e4e3d" stroke-width="24" stroke-linecap="round"/>
      <rect x="958" y="720" width="94" height="30" rx="4" fill="#7d1e1c" opacity=".42"/>
      ${files(215, 650, 1.2)}${files(1180, 660, 0.95)}
    `),
  },
  {
    name: "aadhaar-neutral.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#dfe9ec"/>
      <rect y="0" width="1536" height="286" fill="#b8cdd5"/>
      <rect x="124" y="94" width="410" height="122" rx="8" fill="#ffffff"/>
      <text class="label" x="329" y="166" text-anchor="middle">UIDAI AADHAAR</text>
      <rect x="1030" y="156" width="295" height="390" rx="6" fill="#eef3f5"/>
      <rect x="1072" y="210" width="210" height="145" rx="6" fill="#243a48"/>
      <circle cx="1177" cy="282" r="48" fill="#3e8aa5"/>
      <rect x="234" y="610" width="1068" height="172" rx="7" fill="#4d6472"/>
      ${clerkFace("neutral").replaceAll("#77816e", "#23618a")}
      <rect x="670" y="658" width="210" height="72" rx="8" fill="#161f26"/>
      <circle cx="775" cy="693" r="42" fill="#6ca9b8"/>
      <rect x="922" y="652" width="230" height="86" rx="6" fill="#e9f1f4"/>
      <text class="small" x="1037" y="702" text-anchor="middle">ADDRESS PROOF</text>
      ${person(205, 655, 0.74, "#6f503f")}${person(1275, 650, 0.72, "#405262")}
    `),
  },
  {
    name: "aadhaar-approved.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#e3f0ec"/>
      <rect y="0" width="1536" height="286" fill="#b4d2cf"/>
      <rect x="124" y="94" width="410" height="122" rx="8" fill="#ffffff"/>
      <text class="label" x="329" y="166" text-anchor="middle">UIDAI AADHAAR</text>
      <rect x="234" y="610" width="1068" height="172" rx="7" fill="#476d71"/>
      ${clerkFace("smile").replaceAll("#77816e", "#23618a")}
      <rect x="650" y="650" width="250" height="92" rx="8" fill="#17242b"/>
      <circle cx="775" cy="696" r="42" fill="#70b7c8"/>
      <path d="M758 697 L772 713 L800 675" stroke="#dff8e9" stroke-width="14" fill="none" stroke-linecap="round"/>
      <rect x="930" y="658" width="230" height="74" rx="6" fill="#eef7f0"/>
      <text class="small" x="1045" y="703" text-anchor="middle">VERIFIED</text>
    `),
  },
  {
    name: "aadhaar-rejected.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#ded8d5"/>
      <rect y="0" width="1536" height="286" fill="#aaafb3"/>
      <rect x="124" y="94" width="410" height="122" rx="8" fill="#ffffff"/>
      <text class="label" x="329" y="166" text-anchor="middle">UIDAI AADHAAR</text>
      <rect x="234" y="610" width="1068" height="172" rx="7" fill="#5a5551"/>
      ${clerkFace("reject").replaceAll("#77816e", "#23618a")}
      <rect x="665" y="655" width="315" height="78" rx="6" fill="#d6c49e" transform="rotate(-5 822 694)"/>
      <text class="small" x="762" y="702" transform="rotate(-5 762 702)">NO ADDRESS PROOF</text>
      <rect x="1015" y="658" width="160" height="52" rx="8" fill="#7d1e1c" opacity=".55"/>
    `),
  },
  {
    name: "pm-kisan-neutral.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#dfd8c8"/>
      <rect y="0" width="1536" height="304" fill="#9fac80"/>
      <rect x="124" y="100" width="420" height="120" rx="8" fill="#f4edd4"/>
      <text class="label" x="334" y="172" text-anchor="middle">AGRI BANK</text>
      <rect x="1080" y="105" width="260" height="390" rx="8" fill="#d7c79e"/>
      <path d="M1110 410 C1150 320 1202 280 1240 210 C1288 290 1308 350 1300 420 Z" fill="#6f8f42"/>
      <rect x="210" y="604" width="1116" height="182" rx="7" fill="#6b5437"/>
      ${clerkFace("neutral").replaceAll("#77816e", "#7a6d3f")}
      ${files(275, 635, 1.4)}
      <rect x="890" y="650" width="260" height="78" rx="6" fill="#efe5c6"/>
      <text class="small" x="1020" y="696" text-anchor="middle">PM KISAN FORM</text>
      ${person(245, 650, 0.86, "#8a6b43")}
    `),
  },
  {
    name: "pm-kisan-approved.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#e4ead7"/>
      <rect y="0" width="1536" height="304" fill="#a9bf83"/>
      <rect x="124" y="100" width="420" height="120" rx="8" fill="#f4edd4"/>
      <text class="label" x="334" y="172" text-anchor="middle">AGRI BANK</text>
      <rect x="210" y="604" width="1116" height="182" rx="7" fill="#735936"/>
      ${clerkFace("smile").replaceAll("#77816e", "#7a6d3f")}
      <rect x="818" y="644" width="360" height="94" rx="6" fill="#eef1d6"/>
      <text class="small" x="998" y="686" text-anchor="middle">PM KISAN APPROVED</text>
      <text class="small" x="998" y="716" text-anchor="middle">₹2000</text>
      <ellipse cx="660" cy="700" rx="74" ry="26" fill="#247a43"/>
      <text x="660" y="707" text-anchor="middle" font-family="Arial" font-size="18" font-weight="700" fill="#efffed">LINKED</text>
    `),
  },
  {
    name: "pm-kisan-rejected.png",
    svg: frame(`
      <rect width="1536" height="864" fill="#d9d2c6"/>
      <rect y="0" width="1536" height="304" fill="#8d927a"/>
      <rect x="124" y="100" width="420" height="120" rx="8" fill="#f4edd4"/>
      <text class="label" x="334" y="172" text-anchor="middle">AGRI BANK</text>
      <rect x="210" y="604" width="1116" height="182" rx="7" fill="#5f4b36"/>
      ${clerkFace("reject").replaceAll("#77816e", "#7a6d3f")}
      <rect x="810" y="650" width="380" height="82" rx="6" fill="#d6c49e" transform="rotate(-4 1000 691)"/>
      <text class="small" x="928" y="700" transform="rotate(-4 928 700)">LAND PAPERS MISMATCH</text>
      <path d="M285 650 L375 730" stroke="#7d1e1c" stroke-width="16" stroke-linecap="round"/>
      <path d="M375 650 L285 730" stroke="#7d1e1c" stroke-width="16" stroke-linecap="round"/>
    `),
  },
];

for (const scene of scenes) {
  await sharp(Buffer.from(scene.svg)).png().toFile(path.join(outDir, scene.name));
}

console.log(`Generated ${scenes.length} seed images in ${outDir}`);
