"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

function getSnapshot(): boolean {
  const now = new Date();
  const month = now.getMonth();
  const date = now.getDate();
  return (month === 11 && date >= 1) || (month === 0 && date <= 5);
}

function getServerSnapshot(): boolean {
  return false;
}

export function useSeasonalTheme(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
