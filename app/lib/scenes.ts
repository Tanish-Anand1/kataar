export interface Scene {
  id: string;
  label: string;
  description: string;
  imageUrl: string;
  prompt: string;
}

export type SceneId =
  | "exterior"
  | "queue"
  | "clerk-neutral"
  | "clerk-approved"
  | "clerk-rejected"
  | "aadhaar-neutral"
  | "aadhaar-approved"
  | "aadhaar-rejected"
  | "pm-kisan-neutral"
  | "pm-kisan-approved"
  | "pm-kisan-rejected";

export type Outcome = "approved" | "rejected";

export const INITIAL_SCENE_ID: SceneId = "clerk-neutral";

export const OUTCOME_SCENE_IDS: Record<Outcome, SceneId> = {
  approved: "clerk-approved",
  rejected: "clerk-rejected",
};

export const SCENES: ReadonlyArray<Scene> = [
  {
    id: "exterior",
    label: "Panchayat Office",
    description: "Real gram panchayat office exterior",
    imageUrl: "/images/real/exterior.jpg",
    prompt: "Indian panchayat office queue midday realistic",
  },
  {
    id: "queue",
    label: "Waiting Hall",
    description: "Stacks of public records and old office files",
    imageUrl: "/images/real/queue.jpg",
    prompt: "Indian government waiting hall files realistic",
  },
  {
    id: "clerk-neutral",
    label: "At The Clerk",
    description: "Old Indian counter room with clerk at wooden desk",
    imageUrl: "/images/real/clerk-neutral.jpg",
    prompt: "Indian government clerk at wooden desk, office, realistic",
  },
  {
    id: "clerk-approved",
    label: "Stamped File",
    description: "Approved ration card renewal at the counter",
    imageUrl: "/images/real/clerk-approved.jpg",
    prompt: "Clerk smiles nods stamps paper approved",
  },
  {
    id: "clerk-rejected",
    label: "Rejected",
    description: "Returned file for missing documents",
    imageUrl: "/images/real/clerk-rejected.jpg",
    prompt: "Clerk frowns shakes head points exit",
  },
  {
    id: "aadhaar-neutral",
    label: "Aadhaar Address",
    description: "Aadhaar address update counter",
    imageUrl: "/images/real/aadhaar-neutral.jpg",
    prompt: "UIDAI office biometric desk clerk realistic",
  },
  {
    id: "aadhaar-approved",
    label: "Biometric Submitted",
    description: "Aadhaar proof accepted and biometric captured",
    imageUrl: "/images/real/aadhaar-approved.jpg",
    prompt: "Clerk smiles nods stamps paper approved",
  },
  {
    id: "aadhaar-rejected",
    label: "Aadhaar Rejected",
    description: "Aadhaar address proof missing",
    imageUrl: "/images/real/aadhaar-rejected.jpg",
    prompt: "Clerk frowns shakes head points exit",
  },
  {
    id: "pm-kisan-neutral",
    label: "PM Kisan",
    description: "PM Kisan file desk with land records",
    imageUrl: "/images/real/pm-kisan-neutral.jpg",
    prompt: "Rural bank India farmer desk clerk realistic",
  },
  {
    id: "pm-kisan-approved",
    label: "Registration Filed",
    description: "PM Kisan documents matched",
    imageUrl: "/images/real/pm-kisan-approved.jpg",
    prompt: "Clerk smiles nods stamps paper approved",
  },
  {
    id: "pm-kisan-rejected",
    label: "PM Kisan Rejected",
    description: "PM Kisan land record pending",
    imageUrl: "/images/real/pm-kisan-rejected.jpg",
    prompt: "Clerk frowns shakes head points exit",
  },
];

export const SCENE_BY_ID: Readonly<Record<SceneId, Scene>> = SCENES.reduce(
  (acc, scene) => ({ ...acc, [scene.id]: scene }),
  {} as Record<SceneId, Scene>,
);

export function findSceneById(id: string | null | undefined): Scene | null {
  if (!id) return null;
  return SCENES.find((scene) => scene.id === id) ?? null;
}
