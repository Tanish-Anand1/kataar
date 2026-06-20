# Kataar

A Reactor / LingBot demo for the Inception world model hackathon: a user reaches a panchayat clerk and explains a ration card renewal case in Hinglish. The P0 build keeps the demo path deterministic: the LingBot session starts at the clerk desk, and two always-visible dialogue choices directly trigger approved or rejected scene swaps.

## Setup

```bash
pnpm install
copy .env.local.example .env.local
pnpm dev
```

Fill `.env.local` before live testing:

```bash
REACTOR_API_KEY=rk_your_key_here
OPENAI_API_KEY=
```

`OPENAI_API_KEY` is reserved for the P1 LLM intent classifier. P0 does not require it.

## Current Scope

- P0: LingBot provider, token route, clerk desk seed scene, `triggerOutcome("approved" | "rejected")`, and manual dialogue buttons.
- Seed images: local storyboard PNGs are present in `public/images/`.
- Prompt sheet: `scripts/gen-seed-images.md`.

P1 voice capture and intent parsing should only be layered after P0 is live-verified with a real `REACTOR_API_KEY`.
