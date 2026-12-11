import type { EffectId } from "./effects";

// Pre-made stickers in public/examples. They cost nothing to show, so the demo still works
// when the daily limit is reached or the image API is unavailable.
// Each one opens with the effect that suits it best.
export type Example = { id: string; label: string; src: string; effectId: EffectId };

export const EXAMPLES: Example[] = [
  { id: "octopus", label: "Octopus on a keyboard", src: "/examples/octopus-ctrl.webp", effectId: "holo" },
  { id: "cat", label: "Neon cat", src: "/examples/neon-cat.webp", effectId: "glow" },
  { id: "skull", label: "Chrome skull", src: "/examples/chrome-skull.webp", effectId: "chrome" },
  { id: "alien", label: "Floppy alien", src: "/examples/floppy-alien.webp", effectId: "glitter" },
];
