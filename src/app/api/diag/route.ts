import { NextResponse } from "next/server";
export const runtime = "nodejs";

// Diagnostics for setting up env vars. Off in production, because it tells strangers
// which keys exist and lets them make requests with the Replicate token.
// To debug a deployment, set DIAG_ENABLED=on in Vercel, redeploy, check, then remove it again.
const diagEnabled = () =>
  process.env.NODE_ENV !== "production" ||
  (process.env.DIAG_ENABLED ?? "").toLowerCase() === "on";

export async function GET() {
  if (!diagEnabled()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rep = (
    process.env.REPLICATE_API_TOKEN ??
    process.env.REPLICATE_API_KEY ??
    ""
  ).trim();
  const openai = (process.env.OPENAI_API_KEY ?? "").trim();

  // Only whether each key is set, never anything derived from the key itself.
  const result: any = {
    hasReplicate: Boolean(rep),
    hasOpenAI: Boolean(openai),
  };

  try {
    // Cheap, read-only request to verify the token works
    const r = await fetch(
      "https://api.replicate.com/v1/models/fofr/sticker-maker",
      {
        headers: {
          Authorization: `Bearer ${rep}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );
    result.replicateStatus = r.status; // expect 200 if token is valid
    result.replicateOk = r.ok;
  } catch (e: any) {
    result.fetchError = e?.message || String(e);
  }

  return NextResponse.json(result);
}
