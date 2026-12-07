import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        rose: "#D66F91",
        olive: "#526B32",
        cream: "#FFF4E4",
        paper: "#FFFDF8",
        blush: "#E9A0B2",
      },
    },
  },
  plugins: [],
};

export default config;
