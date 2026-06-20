"use client";

import type { DialogueChoice } from "../app/lib/scenarios";

type DialogueChoicesProps = {
  busy: string | null;
  choices: DialogueChoice[];
  disabled: boolean;
  onChoose: (choice: DialogueChoice) => void | Promise<void>;
};

export function DialogueChoices({
  busy,
  choices,
  disabled,
  onChoose,
}: DialogueChoicesProps) {
  return (
    <div className="rounded border border-[#d2c5af] bg-white p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Dialogue choices</h2>
        {busy && <span className="text-xs text-[#8c6d47]">{busy}</span>}
      </div>
      <div className="grid gap-2">
        {choices.map((choice) => (
          <button
            className={
              choice.id === "a"
                ? "rounded border border-[#2d6a4f] bg-[#e9f5ee] px-3 py-3 text-left text-sm font-semibold leading-5 text-[#143b2a] hover:bg-[#d9eddf] disabled:opacity-50"
                : "rounded border border-[#9f2f26] bg-[#fff1ec] px-3 py-3 text-left text-sm font-semibold leading-5 text-[#682019] hover:bg-[#ffe4da] disabled:opacity-50"
            }
            disabled={disabled}
            key={choice.id}
            onClick={() => onChoose(choice)}
          >
            {choice.text}
          </button>
        ))}
      </div>
    </div>
  );
}
