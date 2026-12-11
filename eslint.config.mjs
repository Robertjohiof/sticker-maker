// eslint-config-next 16 ships native flat configs, so the FlatCompat bridge is no longer needed.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,

  globalIgnores(["node_modules/**", ".next/**", "out/**", "build/**", "next-env.d.ts"]),

  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Kept from the original setup: the Replicate output handling uses `any` on purpose.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/ban-ts-comment": "off",
      // Stickers are data URLs, so plain <img> is intentional.
      "@next/next/no-img-element": "off",
    },
  },
]);
