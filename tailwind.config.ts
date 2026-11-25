import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#e7edf3",
          100: "#c4d2e2",
          200: "#9db4ce",
          300: "#7595b9",
          400: "#577ea9",
          500: "#386799",
          600: "#2d537d",
          700: "#203d5c",
          800: "#15283d",
          900: "#0B2C4D", // Brand Primary
          950: "#06182c",
        },
        gold: {
          50: "#fdfbf4",
          100: "#faf5e4",
          200: "#f4e8c1",
          300: "#ecda98",
          400: "#e3b93e",
          500: "#B08D2A", // Brand Accent Gold
          600: "#99781f",
          700: "#795e17",
          800: "#594510",
          900: "#3d2f09",
        },
      },
      fontFamily: {
        serif: ["Times New Roman", "Times", "Liberation Serif", "serif"],
        sans: ["Manrope", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        heading: ["Archivo", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
