# AGENTS.md — Kataar (कतार)

**Built for:** Inception — India's first world model hackathon, June 20 2026, Bangalore
**Builder:** Solo
**Model:** Reactor / LingBot
**Time budget:** ~7 hours of coding time before the 18:30 submission cutoff

---

## 1. What this is

A LingBot world the user walks through (WASD) into a government panchayat office to renew a ration card. At the clerk's desk, the user explains their situation in Hinglish — by voice, or by tapping a dialogue choice. The world responds live: get it right, the clerk stamps the card and the scene shifts to relief. Get it wrong, the clerk pushes the file back and the world loops you to the back of the queue.

Judged on three things — this experience is built to hit all three on purpose:
- **World Model Native:** the scene only resolves because the world itself changes state live; it isn't a video with a quiz bolted on.
- **Real-Time Interactivity:** the outcome is decided by what the user actually says, parsed live, not a pre-scripted branch picker.
- **Usefulness & Potential:** this is what navigating Indian bureaucracy in a language most AI demos don't speak actually feels like — the rejection-loop *is* the point, not just a game mechanic.

---

## 2. Hard constraints — read before writing any code

- You are ONE person. Do not build anything not listed under P0/P1 below without checking back.
- LingBot requires a seed image AND a text prompt for every scene. Both are mandatory and must describe the same thing.
- **Never write camera-motion verbs** (pan, zoom, dolly, fly toward, walk into) in any LingBot prompt. WASD drives the camera. Verbs fight the controls and degrade output.
- The demo runs live, on venue wifi, in a room with ~30 other teams. Any feature that can silently fail (mic permission denied, LLM API timeout, network drop) MUST have a manual override that still completes the demo.
- Submission is a working live demo at 19:00, not a finished product. Build in the priority order below, stop adding scope once P0 is rock solid and rehearsed.

---

## 3. Build priority — P0 first, P1 only if P0 is solid and rehearsed

**P0 — must work no matter what:**
1. LingBot session connects and renders one scene (seed image + prompt) — proves the API connection works at all.
2. `triggerOutcome('approved' | 'rejected')` function that calls `set_prompt` with a new seed image + prompt, swapping the visible scene.
3. Two always-visible dialogue buttons that call `triggerOutcome` directly — zero parsing, zero network dependency, zero failure mode. This is the path you fall back to live if anything else breaks.

**P1 — only after P0 demos cleanly start to finish at least once:**
4. Web Speech API mic capture, transcript shown on screen.
5. Keyword/regex intent parser on the transcript — instant, no network call.
6. LLM intent classifier as the "smart" tier — runs in parallel with the keyword parser, used if it returns in time, otherwise the keyword result (already computed) is used. The UI is never blocked waiting on the network.
7. Full WASD walk across all three pre-desk scenes (exterior → queue → desk) instead of starting the player already at the desk.

**Explicitly out of scope today:** multiple grievance types, accounts, persistence, mobile layout, voiceover/audio polish. If you have time left after P0+P1 are rehearsed, polish demo pacing before adding any of this.

---

## 4. File structure

```
kataar/
├── AGENTS.md                     ← this file
├── README.md
├── .env.local.example
├── package.json
├── app/
│   ├── page.tsx                  ← main view, mounts ReactorProvider + SceneView
│   ├── layout.tsx
│   ├── api/
│   │   └── intent/route.ts       ← [P1] server-side LLM intent classification
│   └── lib/
│       ├── reactor-client.ts     ← Reactor SDK init wrapper
│       ├── scenes.ts             ← seed image + prompt definitions, all 5 scenes
│       ├── intent-keyword.ts     ← [P1] regex/keyword fallback parser
│       └── intent-llm.ts         ← [P1] LLM call wrapper, used by api/intent
├── components/
│   ├── SceneView.tsx             ← [P0] renders the LingBot video track
│   ├── DialogueChoices.tsx       ← [P0] always-visible override buttons
│   ├── VoiceInput.tsx            ← [P1] mic button, Web Speech API capture
│   └── DebugPanel.tsx            ← shows current scene/intent state while building; strip before demo
├── public/
│   └── images/
│       ├── exterior.png
│       ├── queue.png
│       ├── clerk-neutral.png
│       ├── clerk-approved.png
│       └── clerk-rejected.png
└── scripts/
    └── gen-seed-images.md        ← exact prompts to paste into any image generator
```

---

## 5. Scenes — seed image prompt + matching LingBot text prompt

Generate these five images first (any image generator), save to `public/images/` with the exact filenames above. The LingBot text prompt below each MUST describe what the image actually shows — alignment between image and text is required or output degrades.

### exterior.png
> A weathered government panchayat office building stands at the center of frame, its faded yellow paint and iron-grille windows catching harsh midday sun. In the near plane, a cracked concrete step and a hand-painted signboard listing office hours; in the mid plane, a queue of people waiting in patchy shade under a neem tree; in the far plane, a dusty street with parked two-wheelers and tin-roofed shops. The air feels heavy with heat and quiet bureaucratic tension.

### queue.png
> Inside a dim government hall, fluorescent tube lights flicker over rows of plastic chairs filled with waiting villagers clutching folders of documents. In the near plane, a stack of worn case files and a ceiling fan's shadow on the floor; in the mid plane, a long wooden counter with frosted glass dividers; in the far plane, a corridor leading toward a clerk's office lit by a single window. The atmosphere is tense and slow, thick with the stillness of long waiting.

### clerk-neutral.png
> A government clerk sits behind a cluttered wooden desk stacked with paper files, a rubber stamp and ink pad within reach, looking up expectantly. In the near plane, scattered forms and a steel name-plate; in the mid plane, the clerk's tired but attentive face lit by a desk lamp; in the far plane, a wall calendar and a faded government scheme poster. The mood is procedural and watchful, waiting on what's said next.

### clerk-approved.png
> The same clerk smiles faintly, pressing a red stamp onto a renewed ration card and sliding it across the desk. In the near plane, the freshly stamped card catching the light; in the mid plane, the clerk's relaxed posture and a token being handed back; in the far plane, the hall behind looking brighter, sunlight spilling further in. The atmosphere lifts into quiet relief.

### clerk-rejected.png
> The clerk shakes his head and pushes the file back across the desk, pointing toward the door without a word. In the near plane, the unstamped form sliding back, ink pad untouched; in the mid plane, the clerk's expression closing off, already moving to the next file; in the far plane, the queue hall stretching out again, the line looking longer than before. The mood turns flat and heavy, the same waiting room repeating itself.

---

## 6. Intent resolution — three tiers, running together, not in sequence

**Tier 0 — DialogueChoices buttons (P0, always live, zero risk):**
- Button A: "Mera Aadhaar aur purana ration card dono hain" → `triggerOutcome('approved')`
- Button B: "Sirf Aadhaar hai, baki kuch nahi pata" → `triggerOutcome('rejected')`
These are visible on screen at all times, including after voice is layered in. They are the override, not a last resort hidden in a menu.

**Tier 1 — keyword parser (P1, `intent-keyword.ts`, instant, no network):**
```ts
const APPROVE_KEYWORDS = ["aadhaar", "purana ration card", "address proof", "bpl"];
// 2+ matches in transcript → approved, else → rejected
```

**Tier 2 — LLM classifier (P1, `intent-llm.ts`, called via `api/intent/route.ts`):**
System prompt to use verbatim:
```
You are classifying a spoken Hinglish sentence from someone explaining
their ration card renewal case to a government clerk.
Respond with exactly one word: APPROVE, REJECT, or UNCLEAR.
APPROVE only if they clearly mention having BOTH an Aadhaar card AND
either their old ration card or an address proof document.
Otherwise REJECT. If the sentence is too garbled to classify, say UNCLEAR.
```
Use a fast, cheap model for this — single-word classification, no reason to spend latency or budget on anything bigger (`claude-haiku-4-5` is a good fit).

**Runtime resolution order:** the instant the transcript is final, kick off Tier 1 and Tier 2 at the same time. If Tier 2 returns within 1.5s, use its result. If it doesn't return in time or errors, the Tier 1 result — already computed — is what's already on screen. The UI never blocks on the network call. Tier 0 buttons remain tappable the entire time as a manual override regardless of what Tier 1/2 are doing.

---

## 7. Environment variables (`.env.local`)

```
REACTOR_API_KEY=
OPENAI_API_KEY=
```
(`intent-llm.ts` should use the OpenAI API by default — swap providers there if needed, the classifier prompt is provider-agnostic.)

---

## 8. Setup steps, in order

1. `npx create-reactor-app kataar --model=lingbot`
2. Drop this file into the project root as `AGENTS.md`.
3. Fill in `.env.local` from the example above.
4. Generate the five seed images using the prompts in section 5, save into `public/images/` with the exact filenames.
5. Build P0 end to end. Confirm the LingBot session connects, both buttons swap the scene correctly, before touching anything in P1.
6. Layer P1 only once P0 has been demoed successfully at least once, start to finish, out loud, to yourself.

---

## 9. Demo script — rehearse this exact shape, ~70 seconds

1. Hook line: state the real problem in one sentence before touching the keyboard.
2. Walk to the desk (WASD).
3. Say the wrong thing on purpose — world loops back to the queue. Name what that loop represents.
4. Say the right thing — scene swaps to approved.
5. Closing line tying it to usefulness: who this is actually for, and why English-only AI demos don't reach them.

Rehearse this twice before 18:30. The demo story decides more of your score than any feature on this list.
