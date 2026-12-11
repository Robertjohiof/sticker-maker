"use client";

import { useState, type CSSProperties, type PointerEvent } from "react";
import { getEffect, type EffectId } from "./effects";

type Props = {
  src: string;
  effectId: EffectId;
};

const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Shows a sticker with a simulated print effect.
// - The pointer position (0–1 on each axis) is written to the CSS variables --mx/--my.
//   globals.css uses them to tilt the card and move the shine. With no pointer the card sways by itself.
// - The effect layer uses the sticker image itself as a CSS mask, so the shine only covers
//   the sticker's opaque pixels, not the transparent background around it.
// The parent gives this component key={effectId}, so the light toggle resets when the effect changes.
export default function EffectPreview({ src, effectId }: Props) {
  const effect = getEffect(effectId);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  // false = normal light, true = the special light the material reacts to (flash / darkness).
  const [special, setSpecial] = useState(false);

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      x: clamp((e.clientX - rect.left) / rect.width),
      y: clamp((e.clientY - rect.top) / rect.height),
    });
  }

  const cardStyle = pointer
    ? ({ "--mx": pointer.x, "--my": pointer.y } as CSSProperties)
    : undefined;

  const maskStyle: CSSProperties = {
    WebkitMaskImage: `url("${src}")`,
    maskImage: `url("${src}")`,
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
  };

  const hasOverlay = effect.id !== "none" && effect.id !== "glow";

  return (
    <div className="space-y-4">
      <div
        className={`fx-stage fx-${effect.id} ${special ? "fx-special" : ""}`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setPointer(null)}
      >
        <div className={`fx-card ${pointer ? "" : "fx-idle"}`} style={cardStyle}>
          {/* eslint-disable-next-line @next/next/no-img-element -- data/blob URLs, next/image adds nothing here */}
          <img src={src} alt="Sticker preview" className="fx-base" />
          {effect.id === "glow" && (
            // A second copy of the sticker, turned into a green glow map by the SVG filter below.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt="" aria-hidden="true" className="fx-glow-layer" />
          )}
          {hasOverlay && <div className="fx-overlay" style={maskStyle} aria-hidden="true" />}
          {(effect.id === "holo" || effect.id === "glitter" || effect.id === "chrome") && (
            <div className="fx-glint" style={maskStyle} aria-hidden="true" />
          )}
        </div>
      </div>

      {effect.lightToggle && (
        <div
          className="flex justify-center gap-2"
          role="group"
          aria-label="Lighting for the preview"
        >
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={special === value}
              onClick={() => setSpecial(value)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                special === value
                  ? "bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-white shadow-lg shadow-cyan-500/30"
                  : "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700"
              }`}
            >
              {value ? effect.lightToggle!.on : effect.lightToggle!.off}
            </button>
          ))}
        </div>
      )}

      <p className="text-center text-sm text-slate-400">
        <span className="font-medium text-slate-200">{effect.label}:</span> {effect.description}{" "}
        {effect.id !== "none" && "Move the pointer over the sticker to tilt it. A simulation, not a print proof."}
      </p>

      {/* Glow map: light pixels become glowing green, dark pixels disappear.
          Alpha row: 0.6R + 1.2G + 0.2B - 0.55, so white glows fully and dark colours not at all. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <filter
            id="fx-glow-filter"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.78  0 0 0 0 1  0 0 0 0 0.4  0.6 1.2 0.2 0 -0.55"
              result="lum"
            />
            <feComposite in="lum" in2="SourceAlpha" operator="in" result="shape" />
            <feGaussianBlur in="shape" stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="blur" />
              <feMergeNode in="shape" />
            </feMerge>
          </filter>
        </defs>
      </svg>
    </div>
  );
}
