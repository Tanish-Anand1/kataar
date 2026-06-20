"use client";

import {
  useLingbotTrack,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";
import { useEffect, useRef } from "react";
import type { Scene } from "../app/lib/scenes";

type SceneViewProps = {
  actionLabel: string | null;
  actionLabelVisible: boolean;
  busy: string | null;
  currentScene: Scene;
  error: string | null;
  finalResult: { approvedCount: number; totalCount: number } | null;
  scenarioTitle: string;
  snapshot: LingbotStateMessage | null;
  lingbotStatus: string;
};

const STATUS_LABEL: Record<string, string> = {
  disconnected: "Disconnected",
  connecting: "Connecting",
  waiting: "Waiting for GPU",
  ready: "Connected",
};

export function SceneView({
  actionLabel,
  actionLabelVisible,
  busy,
  currentScene,
  error,
  finalResult,
  scenarioTitle,
  snapshot,
  lingbotStatus,
}: SceneViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mainVideoTrack = useLingbotTrack("main_video");
  const started = snapshot?.started === true;
  const running = snapshot?.running === true;
  const hasResultOverlay = finalResult !== null;
  const showLoading = !started || busy || error;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !mainVideoTrack) return;

    const stream = new MediaStream([mainVideoTrack]);
    video.srcObject = stream;
    video.play().catch(() => {});

    return () => {
      if (video.srcObject === stream) {
        video.srcObject = null;
      }
    };
  }, [mainVideoTrack]);

  return (
    <section className="absolute inset-0 min-h-screen overflow-hidden bg-black">
      <video
        autoPlay
        className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${
          started && !error ? "opacity-100" : "opacity-0"
        }`}
        disablePictureInPicture
        muted
        playsInline
        ref={videoRef}
        style={{
          objectFit: "cover",
          transform: "translateZ(0)",
        }}
      />

      {!started && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,#1f1a14_0,#050505_65%)]" />
      )}

      <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex items-start justify-between gap-3 md:left-4 md:right-4 md:top-4">
        <div className="min-w-0">
          <p className="truncate text-xs uppercase tracking-[0.18em] text-white/70">
            {scenarioTitle}
          </p>
          <h2 className="truncate text-2xl font-semibold tracking-tight text-white lg:text-3xl">
            Explore
          </h2>
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <span className="rounded border border-white/15 bg-black/55 px-2 py-1 text-xs font-medium text-white backdrop-blur">
            Explore: {STATUS_LABEL[lingbotStatus] ?? lingbotStatus}
          </span>
        </div>
      </div>

      <div
        className={`action-label ${actionLabelVisible ? "is-visible" : ""}`}
      >
        {actionLabel ?? ""}
      </div>

      {(showLoading || hasResultOverlay) && (
          <div
            className={`absolute inset-0 grid place-items-center p-6 text-center text-white ${
              finalResult
                ? "bg-black/70"
                : "bg-black/35"
            }`}
          >
            <div className="max-w-lg rounded border border-white/20 bg-black/50 p-4 backdrop-blur">
              <p className="text-sm font-semibold">
                {finalResult
                  ? `You completed ${finalResult.approvedCount}/${finalResult.totalCount} office tasks`
                  : error
                  ? "Fallback scene active"
                  : busy
                    ? busy
                    : lingbotStatus === "ready"
                      ? "Preparing explore world"
                      : "Connecting..."}
              </p>
              <p className="mt-2 text-xs leading-5 text-white/75">
                {finalResult
                  ? "You are ready for the real counter."
                  : error ??
                  (running
                    ? currentScene.description
                    : "WASD and arrow controls activate as soon as the world starts.")}
              </p>
            </div>
          </div>
      )}
    </section>
  );
}
