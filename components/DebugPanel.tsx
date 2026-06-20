"use client";

import type { LingbotStateMessage } from "@reactor-models/lingbot";
import type { Scene } from "../app/lib/scenes";

type DebugPanelProps = {
  busy: string | null;
  currentScene: Scene;
  snapshot: LingbotStateMessage | null;
  status: string;
};

export function DebugPanel({
  busy,
  currentScene,
  snapshot,
  status,
}: DebugPanelProps) {
  if (process.env.NODE_ENV === "production") return null;

  return (
    <div className="rounded border border-[#d2c5af] bg-[#f8f0df] p-3 font-mono text-[11px] leading-5 text-[#5b4732]">
      <div>status: {status}</div>
      <div>scene: {currentScene.id}</div>
      <div>busy: {busy ?? "false"}</div>
      <div>started: {String(snapshot?.started ?? false)}</div>
      <div>chunk: {snapshot?.current_chunk ?? 0}</div>
      <div>action: {snapshot?.current_action || "still"}</div>
    </div>
  );
}
