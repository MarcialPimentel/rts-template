import { playerColor } from "../../../shared/lobby";

/**
 * Map colours for the canvas, read from the `--map-*` tokens in client/src/theme.css so the
 * whole look changes in one file. Each value is read once and cached. Player colours come
 * from the lobby (shared/lobby.ts).
 */
const TOKENS = {
  background: "--map-bg",
  ground: "--map-ground",
  grid: "--map-grid",
  border: "--map-border",
  label: "--map-label",
  selection: "--map-selection",
  hpGood: "--map-hp-good",
  hpMid: "--map-hp-mid",
  hpLow: "--map-hp-low",
  hpBack: "--map-hp-back",
  move: "--map-move",
  attack: "--map-attack",
  rally: "--map-rally",
  boxFill: "--map-box-fill",
  boxLine: "--map-box-line",
} as const;

type ColorName = keyof typeof TOKENS;

const cache = new Map<ColorName, string>();

function read(name: ColorName): string {
  let value = cache.get(name);
  if (value === undefined) {
    value = typeof document === "undefined"
      ? ""
      : getComputedStyle(document.documentElement).getPropertyValue(TOKENS[name]).trim();
    // Magenta makes a missing token obvious on screen instead of silently black.
    if (!value) value = "#ff00ff";
    else cache.set(name, value);
  }
  return value;
}

export const COLORS = Object.fromEntries(
  (Object.keys(TOKENS) as ColorName[]).map((name) => [name, ""]),
) as Record<ColorName, string>;
for (const name of Object.keys(TOKENS) as ColorName[]) {
  Object.defineProperty(COLORS, name, { get: () => read(name), enumerable: true });
}

/** GDD: each player keeps the colour they picked in the lobby, on both players' screens. */
export function teamColor(owner: number, colors: readonly number[]): { fill: string; dark: string } {
  return playerColor(colors, owner);
}
