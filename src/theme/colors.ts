// Palette matched to the new Flahy website design.
// Keep in sync with the `colors` block in tailwind.config.js.
export const colors = {
  primary: "#6E2436", // Burgundy - primary actions, active states
  "primary-dark": "#4A1523", // Pressed / emphasis
  "primary-soft": "#F3E3DC", // Tinted burgundy backgrounds (selected chips, badges)
  "on-primary": "#FFFDF9", // Text/icons on primary
  secondary: "#2A6F5E", // Deep green - secondary accent
  background: "#FCF5EC", // Cream
  card: "#FFFDF9", // Warm white
  input: "#FFFDF9",
  accent: "#BCDFCA", // Mint
  "accent-strong": "#79C2A5",
  mint: "#E4F1E8", // Pale mint (hero / info surfaces)
  "text-primary": "#2B1318", // Dark wine
  "text-secondary": "#5A484A",
  "text-muted": "#8C7C7A", // Placeholders, hints, inactive icons
  border: "#E6DACB",
  surface: "#F6EBDD", // Sand - chips, input fills, chat bubbles
  "surface-strong": "#CFC9BF",
  error: "#B3261E",
  "error-soft": "#FBE9E7",
} as const;

// Shared font family. Registered natively on iOS (UIAppFonts) and Android
// (res/font/montserrat.xml), so fontWeight picks the matching face.
export const fontFamily = "Montserrat";
