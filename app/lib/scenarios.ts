import type { Outcome, SceneId } from "./scenes";

export type ScenarioId = "ration-card" | "aadhaar-address" | "pm-kisan";

export type DialogueChoice = {
  id: "a" | "b";
  text: string;
  clerkText: string;
  nextTurnId?: string;
  outcome?: Outcome;
};

export type CompletionStep = {
  label: string;
  value: string;
};

export type ScenarioTurn = {
  id: string;
  choices: DialogueChoice[];
};

export type Scenario = {
  id: ScenarioId;
  title: string;
  feeText: string;
  instructionText: string;
  neutralSceneId: SceneId;
  approvedSceneId: SceneId;
  rejectedSceneId: SceneId;
  completionSteps: CompletionStep[];
  turns: ScenarioTurn[];
};

export const SCENARIOS: Scenario[] = [
  {
    id: "ration-card",
    title: "Ration Card Renewal",
    feeText: "Counter fee collected: Rs. 20",
    instructionText:
      "Keep the stamped acknowledgement slip. Return tomorrow with the receipt if the clerk asks for verification.",
    neutralSceneId: "clerk-neutral",
    approvedSceneId: "clerk-approved",
    rejectedSceneId: "clerk-rejected",
    completionSteps: [
      { label: "Documents checked", value: "Aadhaar + old ration card" },
      { label: "Form entry", value: "Renewal form filled at counter" },
      { label: "Fee counter", value: "Rs. 20 collected and noted" },
      { label: "Stamp", value: "Renewal stamp applied on file" },
      { label: "Receipt", value: "Acknowledgement slip issued" },
    ],
    turns: [
      {
        id: "turn-1",
        choices: [
          {
            id: "a",
            text: "I have Aadhaar and Ration Card",
            clerkText: "Good. Bring both documents to the counter.",
            outcome: "approved",
          },
          {
            id: "b",
            text: "I only have Aadhaar",
            clerkText:
              "The old ration card is also required. Bring it from home and come back.",
            outcome: "rejected",
          },
        ],
      },
    ],
  },
  {
    id: "aadhaar-address",
    title: "Aadhaar Address Correction",
    feeText: "Update fee collected: Rs. 50",
    instructionText:
      "Keep the update receipt safely. Check the Aadhaar status after 7 days using the URN on the slip.",
    neutralSceneId: "aadhaar-neutral",
    approvedSceneId: "aadhaar-approved",
    rejectedSceneId: "aadhaar-rejected",
    completionSteps: [
      { label: "Proof checked", value: "Aadhaar + electricity bill" },
      { label: "Biometric", value: "Fingerprint scan captured" },
      { label: "Fee counter", value: "Rs. 50 update fee collected" },
      { label: "Update request", value: "Address correction submitted" },
      { label: "Receipt", value: "URN slip printed" },
    ],
    turns: [
      {
        id: "turn-1",
        choices: [
          {
            id: "a",
            text: "I have my Aadhaar card and electricity bill.",
            clerkText: "Biometric verification is required. Place your hand on the scanner.",
            outcome: "approved",
          },
          {
            id: "b",
            text: "I have Aadhaar, but I do not have address proof.",
            clerkText:
              "Address proof is required: electricity bill, rent agreement, or bank statement. Bring one and come back.",
            outcome: "rejected",
          },
        ],
      },
    ],
  },
  {
    id: "pm-kisan",
    title: "PM Kisan Registration",
    feeText: "Service charge collected: Rs. 0",
    instructionText:
      "Keep your bank passbook and land papers ready. Check beneficiary status after two weeks.",
    neutralSceneId: "pm-kisan-neutral",
    approvedSceneId: "pm-kisan-approved",
    rejectedSceneId: "pm-kisan-rejected",
    completionSteps: [
      { label: "Identity checked", value: "Aadhaar verified" },
      { label: "Land record", value: "Ownership papers matched" },
      { label: "Bank link", value: "Account linkage confirmed" },
      { label: "Registration", value: "PM Kisan entry submitted" },
      { label: "Instruction", value: "Status check after 2 weeks" },
    ],
    turns: [
      {
        id: "turn-1",
        choices: [
          {
            id: "a",
            text: "My Aadhaar, land papers, and bank account are all linked.",
            clerkText:
              "Your PM Kisan registration should appear within two weeks.",
            outcome: "approved",
          },
          {
            id: "b",
            text: "I have Aadhaar, but the land is in my father's name.",
            clerkText:
              "First transfer the land record to your name through the patwari, then come back.",
            outcome: "rejected",
          },
        ],
      },
    ],
  },
];

export function findTurn(scenario: Scenario, turnId: string) {
  return scenario.turns.find((turn) => turn.id === turnId) ?? scenario.turns[0];
}
