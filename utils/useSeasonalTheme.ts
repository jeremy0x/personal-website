"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

function getSnapshot(): boolean {
  const now = new Date();
  const month = now.getMonth();
  const date = now.getDate();
  return (month === 10 && date >= 25) || month === 11 || (month === 0 && date <= 15);
}

function getServerSnapshot(): boolean {
  return false;
}

export function useSeasonalTheme(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
