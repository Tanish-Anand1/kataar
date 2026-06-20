"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  useLingbot,
  useLingbotState,
  type LingbotStateMessage,
} from "@reactor-models/lingbot";

type MoveDirection = "forward" | "backward" | "left" | "right";
type LookDirection = "idle" | "up" | "down" | "left" | "right";

const MOVE_TO_MODEL: Record<MoveDirection, string> = {
  backward: "back",
  forward: "forward",
  left: "strafe_left",
  right: "strafe_right",
};

export function MovementControls() {
  const { sendCommand, status } = useLingbot();
  const [snapshot, setSnapshot] = useState<LingbotStateMessage | null>(null);
  const [pressedMove, setPressedMove] = useState<MoveDirection | null>(null);
  const [pressedLook, setPressedLook] = useState<LookDirection>("idle");
  const keysRef = useRef<Record<string, boolean>>({});
  const touchMoveRef = useRef<MoveDirection | null>(null);
  const touchLookRef = useRef<LookDirection>("idle");
  const readyRef = useRef(false);
  const sendCommandRef = useRef(sendCommand);

  useLingbotState((msg) => setSnapshot(msg));

  const ready = status === "ready" && snapshot?.started === true;

  useEffect(() => {
    sendCommandRef.current = sendCommand;
  }, [sendCommand]);

  useEffect(() => {
    readyRef.current = ready;
    if (!ready) {
      keysRef.current = {};
      touchMoveRef.current = null;
      touchLookRef.current = "idle";
      setPressedMove(null);
      setPressedLook("idle");
    }
  }, [ready]);

  useEffect(() => {
    const sendMove = (movement: string) => {
      if (!readyRef.current) return;
      sendCommandRef.current("set_movement", { movement }).catch(() => {});
    };

    const sendLook = (look: LookDirection) => {
      if (!readyRef.current) return;
      if (look === "left" || look === "right") {
        sendCommandRef
          .current("set_look_horizontal", { look_horizontal: look })
          .catch(() => {});
        sendCommandRef
          .current("set_look_vertical", { look_vertical: "idle" })
          .catch(() => {});
        return;
      }

      if (look === "up" || look === "down") {
        sendCommandRef
          .current("set_look_vertical", { look_vertical: look })
          .catch(() => {});
        sendCommandRef
          .current("set_look_horizontal", { look_horizontal: "idle" })
          .catch(() => {});
        return;
      }

      sendCommandRef
        .current("set_look_horizontal", { look_horizontal: "idle" })
        .catch(() => {});
      sendCommandRef
        .current("set_look_vertical", { look_vertical: "idle" })
        .catch(() => {});
    };

    const intervalId = window.setInterval(() => {
      const keys = keysRef.current;
      let move: MoveDirection | null = touchMoveRef.current;
      let look: LookDirection = touchLookRef.current;

      if (!move) {
        if (keys.w) move = "forward";
        else if (keys.s) move = "backward";
        else if (keys.a) move = "left";
        else if (keys.d) move = "right";
      }

      if (look === "idle") {
        if (keys.arrowup) look = "up";
        else if (keys.arrowdown) look = "down";
        else if (keys.arrowleft) look = "left";
        else if (keys.arrowright) look = "right";
      }

      setPressedMove((current) => (current === move ? current : move));
      setPressedLook((current) => (current === look ? current : look));

      sendMove(move ? MOVE_TO_MODEL[move] : "idle");
      sendLook(look);
    }, 16);

    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const key = event.key.toLowerCase();
      if (!isControlKey(key)) return;
      event.preventDefault();
      keysRef.current[key] = true;
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      const key = event.key.toLowerCase();
      if (!isControlKey(key)) return;
      event.preventDefault();
      keysRef.current[key] = false;
    };

    const clearKeys = () => {
      keysRef.current = {};
      touchMoveRef.current = null;
      touchLookRef.current = "idle";
      sendMove("idle");
      sendLook("idle");
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clearKeys);
    document.addEventListener("visibilitychange", clearKeys);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clearKeys);
      document.removeEventListener("visibilitychange", clearKeys);
      clearKeys();
    };
  }, []);

  if (!ready || !snapshot) return null;

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
      <label className="text-[10px] uppercase tracking-wider text-zinc-500">
        Drive the scene
      </label>

      <p className="mt-2 text-[11px] leading-snug text-zinc-500">
        WASD moves. Arrow keys look. Commands fire instantly.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <PadFrame
          title="Move"
          legend="W A S D"
          top={
            <PadButton
              label="W"
              pressed={pressedMove === "forward"}
              onPress={() => {
                touchMoveRef.current = "forward";
              }}
              onRelease={() => {
                touchMoveRef.current = null;
              }}
            />
          }
          left={
            <PadButton
              label="A"
              pressed={pressedMove === "left"}
              onPress={() => {
                touchMoveRef.current = "left";
              }}
              onRelease={() => {
                touchMoveRef.current = null;
              }}
            />
          }
          right={
            <PadButton
              label="D"
              pressed={pressedMove === "right"}
              onPress={() => {
                touchMoveRef.current = "right";
              }}
              onRelease={() => {
                touchMoveRef.current = null;
              }}
            />
          }
          bottom={
            <PadButton
              label="S"
              pressed={pressedMove === "backward"}
              onPress={() => {
                touchMoveRef.current = "backward";
              }}
              onRelease={() => {
                touchMoveRef.current = null;
              }}
            />
          }
        />

        <PadFrame
          title="Look"
          legend="Arrows"
          top={
            <PadButton
              label="↑"
              pressed={pressedLook === "up"}
              onPress={() => {
                touchLookRef.current = "up";
              }}
              onRelease={() => {
                touchLookRef.current = "idle";
              }}
            />
          }
          left={
            <PadButton
              label="←"
              pressed={pressedLook === "left"}
              onPress={() => {
                touchLookRef.current = "left";
              }}
              onRelease={() => {
                touchLookRef.current = "idle";
              }}
            />
          }
          right={
            <PadButton
              label="→"
              pressed={pressedLook === "right"}
              onPress={() => {
                touchLookRef.current = "right";
              }}
              onRelease={() => {
                touchLookRef.current = "idle";
              }}
            />
          }
          bottom={
            <PadButton
              label="↓"
              pressed={pressedLook === "down"}
              onPress={() => {
                touchLookRef.current = "down";
              }}
              onRelease={() => {
                touchLookRef.current = "idle";
              }}
            />
          }
        />
      </div>
    </div>
  );
}

function isControlKey(key: string) {
  return (
    key === "w" ||
    key === "a" ||
    key === "s" ||
    key === "d" ||
    key === "arrowup" ||
    key === "arrowdown" ||
    key === "arrowleft" ||
    key === "arrowright"
  );
}

function isTypingTarget(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  return (
    element !== null &&
    (element.tagName === "INPUT" ||
      element.tagName === "TEXTAREA" ||
      element.isContentEditable)
  );
}

function PadFrame({
  title,
  legend,
  top,
  left,
  right,
  bottom,
}: {
  title: string;
  legend: string;
  top: ReactNode;
  left: ReactNode;
  right: ReactNode;
  bottom: ReactNode;
}) {
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-950 p-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] uppercase tracking-wider text-zinc-400">
          {title}
        </span>
        <span className="font-mono text-[10px] text-zinc-600">{legend}</span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-1">
        <span />
        {top}
        <span />
        {left}
        <IdleCenter />
        {right}
        <span />
        {bottom}
        <span />
      </div>
    </div>
  );
}

function PadButton({
  label,
  pressed,
  onPress,
  onRelease,
}: {
  label: string;
  pressed: boolean;
  onPress: () => void;
  onRelease: () => void;
}) {
  return (
    <button
      className={[
        "select-none rounded-sm border px-2 py-2 text-center text-sm font-medium transition-colors",
        pressed
          ? "border-brand bg-brand text-brand-fg"
          : "border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-brand hover:text-brand",
      ].join(" ")}
      onMouseDown={onPress}
      onMouseLeave={() => pressed && onRelease()}
      onMouseUp={onRelease}
      onTouchCancel={onRelease}
      onTouchEnd={onRelease}
      onTouchStart={(event) => {
        event.preventDefault();
        onPress();
      }}
      type="button"
    >
      {label}
    </button>
  );
}

function IdleCenter() {
  return (
    <span className="grid place-items-center">
      <span className="h-2 w-2 rounded-full border border-zinc-700" />
    </span>
  );
}
