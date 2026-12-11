// Feature switches read from server env vars.
//
// ENHANCE=on turns on the OpenAI prompt enhancer. It is OFF by default, so the demo
// costs nothing on OpenAI unless you turn it on (and have credits). The page is
// rendered at build time, so redeploy on Vercel after changing it.
export const enhanceEnabled = () =>
  (process.env.ENHANCE ?? "off").toLowerCase() === "on" &&
  Boolean(process.env.OPENAI_API_KEY?.trim());
