export const MUSCLE_GROUPS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Core"] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];
