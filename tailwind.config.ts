import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        shop: {
          void: "#252321",
          deep: "#1C1A18",
          panel: "#302D28",
          raised: "#39352E",
          line: "#5C5346",
          muted: "#C0B6A7",
          text: "#FBF6EB",
        },
        practical: {
          DEFAULT: "#FFB966",
          dim: "#8A6220",
        },
        technical: {
          DEFAULT: "#F6C689",
          dim: "#765632",
        },
        oem: {
          DEFAULT: "#72D8E6",
        },
        community: {
          DEFAULT: "#C58BF2",
        },
        caution: {
          DEFAULT: "#FFB84D",
        },
        danger: {
          DEFAULT: "#FF6B6B",
        },
        confirm: {
          DEFAULT: "#5BE49B",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        panel: "0 1px 0 0 rgba(255,255,255,0.03) inset, 0 20px 40px -24px rgba(0,0,0,0.9)",
        focusRing: "0 0 0 2px #1C1A18, 0 0 0 4px #F6C689",
      },
      backgroundImage: {
        "shop-floor":
          "radial-gradient(120% 80% at 50% 0%, rgba(242,169,59,0.10) 0%, rgba(7,8,10,0) 60%), radial-gradient(80% 60% at 80% 100%, rgba(90,210,230,0.08) 0%, rgba(7,8,10,0) 60%)",
      },
      keyframes: {
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.85" },
        },
      },
      animation: {
        scanline: "scanline 6s linear infinite",
        pulseSoft: "pulseSoft 2.6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
