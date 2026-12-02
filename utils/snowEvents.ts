export const SNOW_SHED_EVENT = "seasonal-snow-shed";
export const SNOW_LAND_EVENT = "seasonal-snow-land";

export interface SnowShedDetail {
  x: number;
  y: number;
  width: number;
  vx?: number;
  vy?: number;
  count?: number;
}

export interface SnowLandDetail {
  x: number;
  size: number;
}

export function emitSnowShed(detail: SnowShedDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SnowShedDetail>(SNOW_SHED_EVENT, { detail }));
}

export function emitSnowLand(detail: SnowLandDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SnowLandDetail>(SNOW_LAND_EVENT, { detail }));
}
