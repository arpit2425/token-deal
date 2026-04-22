import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        panel: "#0f1115",
        border: "#1f2430",
      },
    },
  },
  plugins: [],
};

export default config;
