/**
 * MOVA Aurora Glass design tokens.
 * Mirrored as CSS custom properties in `src/index.css`.
 */
export const bgBase = "#0B0F1A";
export const surface = "#151A28";
export const surfaceAlt = "#0E1320";
export const accent = "#00f4f1";
export const textPrimary = "#E2E8F0";
export const textMuted = "#94A3B8";
export const borderSubtle = "rgba(255,255,255,0.08)";

export const theme = {
  bgBase,
  surface,
  surfaceAlt,
  accent,
  textPrimary,
  textMuted,
  borderSubtle,
} as const;

/**
 * Convert a hex color (3 or 6 digits) to an `rgba()` string at the given alpha.
 */
export function withAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const full =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;
  const value = Number.parseInt(full, 16);

  if (full.length !== 6 || Number.isNaN(value)) return hex;

  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
