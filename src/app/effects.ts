// Sticker effects: each one maps to a real print material (e.g. StickerApp's holographic,
// glitter, reflective, glow-in-the-dark and mirror vinyl).
//
// An effect does two things:
// 1. `promptHint` nudges the AI towards art that works well on that material.
// 2. The preview (EffectPreview.tsx + globals.css) simulates how the material reacts to light.
//    It is an approximation for choosing designs, not a print proof.

export type EffectId = "none" | "holo" | "glitter" | "reflective" | "glow" | "chrome";

export type Effect = {
  id: EffectId;
  label: string;
  description: string;
  promptHint: string;
  // Some materials only show their effect in special light, so the preview gets a toggle.
  lightToggle?: { off: string; on: string };
};

export const EFFECTS: Effect[] = [
  {
    id: "none",
    label: "None",
    description: "Plain vinyl, no effect.",
    promptHint: "",
  },
  {
    id: "holo",
    label: "Holographic",
    description: "Rainbow shimmer that moves when you tilt the sticker.",
    promptHint:
      "bold black outlines, large flat colour areas and light open areas that would shimmer on holographic vinyl",
  },
  {
    id: "glitter",
    label: "Glitter",
    description: "Sparkly surface that catches the light.",
    promptHint: "simple bold shapes with large solid colour areas, minimal fine detail",
  },
  {
    id: "reflective",
    label: "Reflective",
    description: "Looks normal in daylight, lights up in a camera flash or headlights.",
    promptHint: "high contrast, strong silhouette, bold shapes, limited colours",
    lightToggle: { off: "Daylight", on: "Camera flash" },
  },
  {
    id: "glow",
    label: "Glow in the dark",
    description: "Charges in light and glows green in the dark. White and light areas glow strongest.",
    promptHint:
      "dark design with small luminous light-coloured accents like eyes, sparks and outlines, high contrast",
    lightToggle: { off: "Lights on", on: "Lights off" },
  },
  {
    id: "chrome",
    label: "Chrome / mirror",
    description: "Polished metal look with moving reflections.",
    promptHint: "polished chrome metallic elements with bright reflections",
  },
];

export function getEffect(id: EffectId): Effect {
  return EFFECTS.find((e) => e.id === id) ?? EFFECTS[0];
}
