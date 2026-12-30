/**
 * MOVA design tokens mirrored from docs/design/tokens.json
 * and the CSS custom properties in `src/index.css`.
 */
export type ThemeMode = "system" | "light" | "dark";

export interface ThemeTokens {
  canvas: string;
  sidebar: string;
  surface: string;
  selected: string;
  textMain: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  accent: string;
  accentForeground: string;
}

export const lightTokens: ThemeTokens = {
  canvas: "#F7F8F7",
  sidebar: "#F0F2F0",
  surface: "#FFFFFF",
  selected: "#E5EEF3",
  textMain: "#202624",
  textMuted: "#64716C",
  textSubtle: "#87928D",
  border: "#E1E5E2",
  accent: "#0369A1",
  accentForeground: "#FFFFFF",
};

export const darkTokens: ThemeTokens = {
  canvas: "#20201F",
  sidebar: "#191918",
  surface: "#292928",
  selected: "#203541",
  textMain: "#E7E5E4",
  textMuted: "#AAA8A2",
  textSubtle: "#888780",
  border: "#3A3A38",
  accent: "#4A91B5",
  accentForeground: "#10212B",
};

export const themeTokens = {
  light: lightTokens,
  dark: darkTokens,
} as const;
