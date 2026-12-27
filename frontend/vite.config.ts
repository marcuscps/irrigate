import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "../custom_components/irrigate/www",
    emptyOutDir: true,
    target: "es2021",
    sourcemap: false,
    lib: {
      entry: "src/main.ts",
      formats: ["es"],
      fileName: () => "irrigate-configurator.js",
    },
    rollupOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
});
