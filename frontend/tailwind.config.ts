import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        eco: {
          deep: "#013C23",
          primary: "#40741E",
          vibrant: "#61AA1E",
          surface: "#F5F8F2",
          border: "#DCE7D4",
          yellow: "#FAC70F",
          red: "#E9080C"
        }
      },
      fontFamily: {
        sans: ["'Cairo'", "'Inter'", "system-ui", "-apple-system", "sans-serif"]
      }
    }
  },
  plugins: []
} satisfies Config;
