import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Keep the server bundle in a single module. Nitro/Rolldown can otherwise split
// TanStack Start's SSR helpers into circular chunks on edge runtimes, which makes
// every production request fail before the application can render.
const deploymentPreset = process.env["VERCEL"] === "1" ? "vercel" : "cloudflare-module";

const nitroOptions = {
  preset: deploymentPreset,
  inlineDynamicImports: true,
  rollupConfig: {
    output: {
      inlineDynamicImports: true,
    },
  },
} as const;

export default defineConfig({
  plugins: [
    tsConfigPaths(),
    tanstackStart({ server: { entry: "server" } }),
    nitro(nitroOptions),
    viteReact(),
    tailwindcss(),
  ],
});
