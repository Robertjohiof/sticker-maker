"use client";

import { useRef, useState } from "react";
import { Sparkles, Wand2, Download, AlertCircle, Loader2, Upload } from "lucide-react";
import EffectPreview from "./EffectPreview";
import { EFFECTS, getEffect, type EffectId } from "./effects";
import { EXAMPLES, type Example } from "./examples";

type Opt = { id: string; label: string; prompt: string };

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Check the file's first bytes (its "magic number"), not just its name or MIME type,
// which the browser guesses from the extension. Only PNG, JPEG and WebP get through.
async function isAllowedImage(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const ascii = (from: number, to: number) => String.fromCharCode(...head.slice(from, to));
  const isPng = head[0] === 0x89 && ascii(1, 4) === "PNG";
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isWebp = ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  return isPng || isJpeg || isWebp;
}

const STYLE_OPTIONS: Opt[] = [
  {
    id: "sticky-tech",
    label: "Sticky tech",
    prompt:
      "bold clean black outlines, flat cel shading, neon magenta and electric cyan on near-black, computer hardware details, circuit board traces, keyboard keycaps, RGB lighting accents",
  },
  {
    id: "cute",
    label: "Cute chibi",
    prompt: "cute chibi style, rounded shapes, big eyes",
  },
  {
    id: "neon",
    label: "Neon cyberpunk",
    prompt: "neon glow accents, cyberpunk, vibrant colors",
  },
  {
    id: "pastel",
    label: "Pastel kawaii",
    prompt: "pastel palette, kawaii aesthetic",
  },
  { id: "watercolor", label: "Watercolor", prompt: "soft watercolor look" },
  {
    id: "pixel",
    label: "Pixel art",
    prompt: "8-bit pixel art, limited palette",
  },
];

const NEGATIVE_OPTIONS: Opt[] = [
  {
    id: "text",
    label: "No text/logos",
    prompt: "text, watermark, logo, caption, signature",
  },
  {
    id: "edges",
    label: "Clean edges",
    prompt: "jagged edges, aliasing, compression artifacts",
  },
  {
    id: "background",
    label: "No complex background",
    prompt: "busy background, clutter, scenery",
  },
  {
    id: "anatomy",
    label: "Fix anatomy",
    prompt: "extra fingers, mutated hands, bad anatomy",
  },
];

export default function StickerMaker({ enhanceEnabled }: { enhanceEnabled: boolean }) {
  const [prompt, setPrompt] = useState("a cute cyber cat sticker");
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [width, setWidth] = useState(1152);
  const [height, setHeight] = useState(1152);
  const [seed, setSeed] = useState<number | "">("");
  const [styleIds, setStyleIds] = useState<string[]>([]);
  const [negIds, setNegIds] = useState<string[]>(["text", "edges", "anatomy"]);
  const [effectId, setEffectId] = useState<EffectId>("none");
  // "upload" = the user's own image, previewed in the browser only (never sent to the server).
  // "example" = one of the pre-made stickers in public/examples (free, no API call).
  const [source, setSource] = useState<"generated" | "upload" | "example">("generated");
  const [downloadName, setDownloadName] = useState("sticker.webp");
  // Set when generating fails (daily limit, no credit, API down), to point to the examples.
  const [generateFailed, setGenerateFailed] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  const effect = getEffect(effectId);

  const toggle = (ids: string[], id: string, setter: (v: string[]) => void) =>
    setter(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);

  // Uploaded images get a blob: URL; free the previous one so it doesn't stay in memory.
  function releaseObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    setError(null);

    if (file.size > MAX_UPLOAD_BYTES) {
      setError("That image is too large (max 10 MB).");
      return;
    }
    if (!(await isAllowedImage(file))) {
      setError("Only PNG, JPEG or WebP images. PNG/WebP with a transparent background works best.");
      return;
    }

    releaseObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setImgUrl(url);
    setSource("upload");
    setGenerateFailed(false);
  }

  function showExample(example: Example) {
    releaseObjectUrl();
    setError(null);
    setGenerateFailed(false);
    setImgUrl(example.src);
    setSource("example");
    setDownloadName(`${example.id}-sticker.webp`);
    setEffectId(example.effectId);
  }

  async function enhancePrompt() {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/prompt-helper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          styles: effect.promptHint ? [...styleIds, effect.promptHint] : styleIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Enhance failed");
      setPrompt(data.prompt);
    } catch (e: any) {
      setError(e?.message ?? "Prompt helper failed");
    } finally {
      setLoading(false);
    }
  }

  async function generate() {
    setLoading(true);
    setError(null);
    setGenerateFailed(false);
    setImgUrl(null);
    releaseObjectUrl();

    try {
      const styleText = STYLE_OPTIONS.filter((o) => styleIds.includes(o.id))
        .map((o) => o.prompt)
        .concat(effect.promptHint ? [effect.promptHint] : [])
        .join(", ");

      const finalPrompt =
        styleText.length > 0 ? `${prompt}, ${styleText}` : prompt;

      const negativePrompt = NEGATIVE_OPTIONS.filter((o) =>
        negIds.includes(o.id)
      )
        .map((o) => o.prompt)
        .join(", ");

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: finalPrompt,
          negativePrompt: negativePrompt || undefined,
          width,
          height,
          seed: seed === "" ? undefined : Number(seed),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");
      setImgUrl(data.url);
      setSource("generated");
      setDownloadName("sticker.webp");
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong");
      setGenerateFailed(true);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!loading) generate();
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950">
      {/* Simplified static background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-30">
        <div className="absolute top-0 left-0 w-96 h-96 bg-purple-500 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-500 rounded-full blur-3xl" />
      </div>

      <main className="relative mx-auto max-w-4xl px-6 py-12">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 shadow-lg shadow-purple-500/50">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent mb-3">
            Sticker Maker
          </h1>
          <p className="text-slate-400 text-lg">
            Create amazing AI-powered stickers in seconds
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 text-sm font-medium text-slate-300">
              Describe your sticker
            </label>
            <div className="relative">
              <textarea
                className={`w-full rounded-2xl border border-slate-700 bg-slate-900 p-4 ${enhanceEnabled ? "pr-32" : ""} text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none`}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A majestic dragon breathing colorful flames..."
                rows={3}
              />
              {enhanceEnabled && (
              <button
                type="button"
                onClick={enhancePrompt}
                disabled={loading}
                className="absolute right-3 top-3 flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-medium hover:from-purple-500 hover:to-pink-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-500/25"
              >
                <Wand2 className="w-4 h-4" />
                Enhance
              </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block mb-2 text-sm font-medium text-slate-300">
                Width
              </label>
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                type="number"
                min={512}
                max={1536}
                step={64}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block mb-2 text-sm font-medium text-slate-300">
                Height
              </label>
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                type="number"
                min={512}
                max={1536}
                step={64}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block mb-2 text-sm font-medium text-slate-300">
                Seed <span className="text-slate-500">(optional)</span>
              </label>
              <input
                className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                type="number"
                value={seed}
                onChange={(e) =>
                  setSeed(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="1234"
              />
            </div>
          </div>

          <div>
            <label className="block mb-3 text-sm font-medium text-slate-300">
              Style
            </label>
            <div className="flex flex-wrap gap-2">
              {STYLE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggle(styleIds, o.id, setStyleIds)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    styleIds.includes(o.id)
                      ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/50"
                      : "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block mb-3 text-sm font-medium text-slate-300">
              Quality controls
            </label>
            <div className="flex flex-wrap gap-2">
              {NEGATIVE_OPTIONS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggle(negIds, o.id, setNegIds)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    negIds.includes(o.id)
                      ? "bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-lg shadow-rose-500/50"
                      : "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-slate-300">
              Effect
            </label>
            <p className="mb-3 text-xs text-slate-500">
              Tunes the prompt for the print material and shows a live preview of the effect.
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Sticker effect">
              {EFFECTS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  aria-pressed={effectId === o.id}
                  onClick={() => setEffectId(o.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    effectId === o.id
                      ? "bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-white shadow-lg shadow-cyan-500/40"
                      : "bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 text-white text-lg font-bold hover:shadow-2xl hover:shadow-purple-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating magic...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Generate Sticker
              </>
            )}
          </button>

          <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-600 py-3 text-sm text-slate-300 transition-all hover:border-cyan-400 hover:text-white focus-within:ring-2 focus-within:ring-cyan-400">
            <Upload className="w-4 h-4" />
            Or try the effects on your own image (PNG, JPEG or WebP)
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={onUpload}
              className="sr-only"
            />
          </label>

          <div>
            <p className="mb-3 text-center text-sm text-slate-400">
              Or pick an example sticker
            </p>
            <div className="grid grid-cols-4 gap-3" role="group" aria-label="Example stickers">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => showExample(ex)}
                  aria-pressed={source === "example" && imgUrl === ex.src}
                  className={`rounded-2xl border bg-slate-900 p-2 transition-all hover:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    source === "example" && imgUrl === ex.src
                      ? "border-cyan-400 shadow-lg shadow-cyan-500/30"
                      : "border-slate-700"
                  }`}
                >
                  <img src={ex.src} alt={ex.label} className="aspect-square w-full object-contain" />
                </button>
              ))}
            </div>
          </div>
        </form>

        {error && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/50 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <p className="text-rose-300 text-sm">
              {error}
              {generateFailed && (
                <span className="mt-1 block text-slate-300">
                  You can still try every effect on one of the example stickers above.
                </span>
              )}
            </p>
          </div>
        )}

        {imgUrl && (
          <div className="mt-8 space-y-4">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-3xl blur-lg opacity-40 group-hover:opacity-60 transition-opacity" />
              <div className="relative bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 border border-slate-700">
                {/* key resets the preview's light toggle when the effect changes */}
                <EffectPreview key={effectId} src={imgUrl} effectId={effectId} />
              </div>
            </div>

            {/* Download button: not for uploads, which are already on the user's machine */}
            <div className={`flex justify-center not-prose ${source === "upload" ? "hidden" : ""}`}>
              <a
                href={imgUrl!}
                download={downloadName}
                className="no-url-after inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 text-white border border-slate-700 hover:bg-slate-700 transition-all shadow-lg"
              >
                <Download className="w-5 h-5" />
                Download WebP
              </a>
            </div>
          </div>
        )}

        <div className="mt-12 text-center">
          <p className="text-xs text-slate-500">
            Powered by Replicate{enhanceEnabled ? " & OpenAI" : ""} • For educational use
          </p>
        </div>
      </main>
    </div>
  );
}
