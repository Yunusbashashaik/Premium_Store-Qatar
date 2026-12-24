// A single settings row saves all four choices atomically.
export const DEFAULT_SEASONAL = Object.freeze({
  enabled: false,
  season: "winter",
  speed: "normal",
  size: "small",
});

export const SEASONS = Object.freeze(["spring", "summer", "autumn", "winter"]);
export const SEASON_SPEEDS = Object.freeze(["slow", "normal", "fast"]);
export const SPEED_FACTORS = Object.freeze({ slow: 0.65, normal: 1, fast: 1.6 });
export const SEASON_SIZES = Object.freeze(["small", "medium", "large"]);
export const SIZE_FACTORS = Object.freeze({ small: 1, medium: 1.5, large: 2 });

export function isSeasonalSettings(value) {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && typeof value.enabled === "boolean"
    && SEASONS.includes(value.season) && SEASON_SPEEDS.includes(value.speed)
    // Old database rows and exports predate size. They retain the approved small effect.
    && (value.size === undefined || SEASON_SIZES.includes(value.size));
}

export function normalizeSeasonalSettings(value) {
  return isSeasonalSettings(value)
    ? { enabled: value.enabled, season: value.season, speed: value.speed, size: value.size ?? DEFAULT_SEASONAL.size }
    : { ...DEFAULT_SEASONAL };
}
