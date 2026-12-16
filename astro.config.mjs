import { defineConfig } from "astro/config";
import { SITE } from "./src/lib/site.ts";

export default defineConfig({
  site: SITE, // https://kurjerzy.ru
  output: "static",
});
