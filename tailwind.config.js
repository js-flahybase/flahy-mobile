/** @type {import('tailwindcss').Config} */

// Warm neutrals taken from the Flahy website. They replace Tailwind's cool
// default grays so existing `gray-*` / `white` classes render on-brand.
const warmGray = {
    50: "#FAF4EC",
    100: "#F6EBDD",
    200: "#EADFD2",
    300: "#CFC9BF",
    400: "#A99C97",
    500: "#85746F",
    600: "#5A484A",
    700: "#46353A",
    800: "#2B1318",
    900: "#1E0C10",
};

module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
        // Keep in sync with src/theme/colors.ts
        colors: {
            primary: "#6E2436",
            "primary-dark": "#4A1523",
            "primary-soft": "#F3E3DC",
            "on-primary": "#FFFDF9",
            secondary: "#2A6F5E",
            background: "#FCF5EC", // Cream
            card: "#FFFDF9",
            input: "#FFFDF9",
            accent: "#BCDFCA",
            "accent-strong": "#79C2A5",
            mint: "#E4F1E8",
            "text-primary": "#2B1318",
            "text-secondary": "#5A484A",
            "text-muted": "#8C7C7A",
            border: "#E6DACB",
            surface: "#F6EBDD",
            "surface-strong": "#CFC9BF",
            error: "#B3261E",
            "error-soft": "#FBE9E7",
            white: "#FFFDF9",
            black: "#2B1318",
            gray: warmGray,
            slate: warmGray,
        },
        fontFamily: {
            sans: ['Montserrat'],
            system: ['Montserrat'],
            modern: ['Montserrat'],
        }
    },
  },
  plugins: [],
}
