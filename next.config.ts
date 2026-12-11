import type { NextConfig } from "next";

// Next.js 16 no longer runs ESLint during `next build` (the `eslint` option is gone),
// and the build now fails on TypeScript errors instead of ignoring them.
// Run `pnpm lint` and `pnpm exec tsc --noEmit` locally before pushing.
const nextConfig: NextConfig = {
  // Stickers are data URLs shown with plain <img>, so the image optimizer isn't used.
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
