// A single settings row saves all three choices atomically.
export const DEFAULT_SEASONAL = Object.freeze({
  enabled: false,
  season: "winter",
  speed: "normal",
});

export const SEASONS = Object.freeze(["spring", "summer", "autumn", "winter"]);
export const SEASON_SPEEDS = Object.freeze(["slow", "normal", "fast"]);
export const SPEED_FACTORS = Object.freeze({ slow: 0.65, normal: 1, fast: 1.6 });

export function isSeasonalSettings(value) {
  return !!value && typeof value === "object" && !Array.isArray(value)
    && typeof value.enabled === "boolean"
    && SEASONS.includes(value.season) && SEASON_SPEEDS.includes(value.speed);
}

export function normalizeSeasonalSettings(value) {
  return isSeasonalSettings(value)
    ? { enabled: value.enabled, season: value.season, speed: value.speed }
    : { ...DEFAULT_SEASONAL };
}
