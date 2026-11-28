import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// the libraries go in their own files: they rarely change, so after a new deploy a returning
// visitor's browser still has them and fetches only the site's own code again
const VENDORS = {
  react: ["react", "react-dom", "scheduler"],
  motion: ["framer-motion", "motion-dom", "motion-utils"],
  gsap: ["gsap", "lenis"],
};

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          const pkg = id.split("node_modules/").pop().split("/")[0];
          return Object.keys(VENDORS).find((k) => VENDORS[k].includes(pkg));
        },
      },
    },
  },
});
