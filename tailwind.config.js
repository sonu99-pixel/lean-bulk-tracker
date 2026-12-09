/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        surface2: "var(--surface-2)",
        ink: "var(--ink)",
        muted: "var(--muted)",
        line: "var(--line)",
        accent: "var(--accent)",
        accentSoft: "var(--accent-soft)",
        onAccent: "var(--on-accent)",
        success: "var(--success)",
        successSoft: "var(--success-soft)",
        warn: "var(--warn)",
        warnSoft: "var(--warn-soft)",
        danger: "var(--danger)",
      },
      fontFamily: {
        sans: ['"Avenir Next"', '"Segoe UI Variable"', "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: { xl2: "1.25rem" },
    },
  },
  plugins: [],
};
