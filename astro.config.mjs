import { defineConfig, fontProviders } from "astro/config";
import { SITE } from "./src/lib/site.ts";

export default defineConfig({
  site: SITE, // https://kurjerzy.ru
  output: "static",
  build: {
    // CSS is ~4.5KB — just over Vite's 4KB auto-inline limit; always inline
    // to drop the render-blocking `/_astro/*.css` request flagged by Lighthouse.
    inlineStylesheets: "always",
  },
  fonts: [
    {
      // Brand / LCP text (h1.brand) — self-hosted, no fonts.googleapis.com
      provider: fontProviders.fontsource(),
      name: "Fraunces",
      cssVariable: "--font-display",
      weights: ["100 900"],
      styles: ["normal"],
      subsets: ["latin", "latin-ext"],
      formats: ["woff2"],
      display: "swap",
      fallbacks: ["Iowan Old Style", "Palatino Linotype", "serif"],
    },
    {
      // Body UI (ru/en/pl) — include cyrillic + latin-ext
      provider: fontProviders.fontsource(),
      name: "Source Sans 3",
      cssVariable: "--font-body",
      weights: ["200 900"],
      styles: ["normal"],
      subsets: ["latin", "latin-ext", "cyrillic"],
      formats: ["woff2"],
      display: "swap",
      fallbacks: ["Segoe UI", "system-ui", "sans-serif"],
    },
  ],
});
