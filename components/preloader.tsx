"use client";

import { useLayoutEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";

export const PRELOADER_SESSION_KEY = "hasSeenHiPreloader";

const PRELOADER_VISIBLE_MS = 2000;
const PRELOADER_TOTAL_MS = 2500;

export const Preloader = () => {
  const prefersReducedMotion = useReducedMotion();
  const isSeasonal = useSeasonalTheme();
  const [fadeOut, setFadeOut] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [shouldRender, setShouldRender] = useState(true);

  useLayoutEffect(() => {
    const hasSeenAnimation = sessionStorage.getItem(PRELOADER_SESSION_KEY);

    if (hasSeenAnimation) {
      setTimeout(() => {
        setIsLoading(false);
        setShouldRender(false);
      }, 0);
      return;
    }

    const fadeDelay = prefersReducedMotion ? 0 : PRELOADER_VISIBLE_MS;
    const totalDuration = prefersReducedMotion ? 150 : PRELOADER_TOTAL_MS;
    const exitDuration = prefersReducedMotion ? 150 : 500;

    const fadeTimer = window.setTimeout(() => {
      setFadeOut(true);
    }, fadeDelay);

    const doneTimer = window.setTimeout(() => {
      sessionStorage.setItem(PRELOADER_SESSION_KEY, "true");
      setIsLoading(false);
    }, totalDuration);

    const unmountTimer = window.setTimeout(() => {
      setShouldRender(false);
    }, totalDuration + exitDuration);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [prefersReducedMotion]);

  if (!shouldRender) {
    return null;
  }

  const d = prefersReducedMotion ? 0.01 : 0.8;
  const e = prefersReducedMotion ? 0.01 : 0.3;
  const s = prefersReducedMotion ? 0 : 0.7;
  const t = prefersReducedMotion ? 0.01 : 0.5;
  const u = prefersReducedMotion ? 0 : 1.0;
  const v = prefersReducedMotion ? 0.15 : 0.5;
  const w = prefersReducedMotion ? 0 : 1.3;

  return (
    <motion.div
      id="site-preloader"
      aria-hidden="true"
      className={`fixed inset-0 z-50 flex min-h-screen items-center justify-center bg-white text-neutral-900 dark:bg-neutral-900 dark:text-white ${
        isLoading ? "pointer-events-auto" : "pointer-events-none"
      }`}
      initial={{ opacity: 1 }}
      animate={{ opacity: isLoading ? 1 : 0 }}
      transition={{ duration: v }}
    >
      {isLoading && (
        <div
          className="flex flex-col items-center"
          style={{
            opacity: fadeOut ? 0 : 1,
            transition: `opacity ${v}s`,
          }}
        >
          <svg viewBox="0 0 100 100" className="h-32 w-32 overflow-visible">
            <motion.circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: d, ease: "easeInOut" }}
            />
            {isSeasonal && (
              <motion.g
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -18, rotate: -14 }
                }
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                style={{ originX: 0.5, originY: 1 }}
                transition={
                  prefersReducedMotion
                    ? { duration: e }
                    : {
                        opacity: { duration: 0.15, delay: s },
                        default: {
                          type: "spring",
                          stiffness: 260,
                          damping: 13,
                          delay: s,
                        },
                      }
                }
              >
                <defs>
                  <linearGradient
                    id="santa-cap-red"
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0.4"
                  >
                    <stop offset="0" stopColor="#b91c1c" />
                    <stop offset="0.35" stopColor="#ef4444" />
                    <stop offset="0.7" stopColor="#dc2626" />
                    <stop offset="1" stopColor="#991b1b" />
                  </linearGradient>
                  <radialGradient id="santa-cap-fur" cx="0.4" cy="0.3" r="0.8">
                    <stop offset="0.5" stopColor="#ffffff" />
                    <stop offset="1" stopColor="#d4d4d4" />
                  </radialGradient>
                </defs>
                {/* Shadow on the forehead */}
                <path
                  d="M 22 31 Q 50 14 80 31"
                  stroke="#000000"
                  strokeOpacity="0.12"
                  strokeWidth="5"
                  fill="none"
                />
                {/* Cap body flopping to the right */}
                <path
                  d="M 24 17 C 25 -3 50 -12 68 -7 C 84 -3 95 12 96 31 C 92 19 85 11 76 17 Z"
                  fill="url(#santa-cap-red)"
                />
                {/* Underside of the flop, fold crease and sheen */}
                <path
                  d="M 76 17 C 84 11 91 19 96 31 C 92 21 84 13 76 17 Z"
                  fill="#7f1d1d"
                  fillOpacity="0.45"
                  stroke="none"
                />
                <path
                  d="M 66 -3 C 74 0 80 6 83 12"
                  stroke="#7f1d1d"
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                  fill="none"
                />
                <path
                  d="M 34 4 C 40 -3 48 -6 56 -6"
                  stroke="#ffffff"
                  strokeOpacity="0.35"
                  strokeWidth="2"
                  fill="none"
                />
                {/* Fluffy fur brim */}
                <path
                  d="M 17 22 A 2.6 2.6 0 0 1 24.3 16.7 A 2.6 2.6 0 0 1 31.7 12.7 A 2.6 2.6 0 0 1 39 10 A 2.6 2.6 0 0 1 46.3 8.7 A 2.6 2.6 0 0 1 53.7 8.7 A 2.6 2.6 0 0 1 61 10 A 2.6 2.6 0 0 1 68.3 12.7 A 2.6 2.6 0 0 1 75.7 16.7 A 2.6 2.6 0 0 1 83 22 A 4.6 4.6 0 0 1 84 31 A 2.6 2.6 0 0 1 76.4 26.1 A 2.6 2.6 0 0 1 68.9 22.4 A 2.6 2.6 0 0 1 61.3 19.9 A 2.6 2.6 0 0 1 53.8 18.7 A 2.6 2.6 0 0 1 46.2 18.7 A 2.6 2.6 0 0 1 38.7 19.9 A 2.6 2.6 0 0 1 31.1 22.4 A 2.6 2.6 0 0 1 23.6 26.1 A 2.6 2.6 0 0 1 16 31 A 4.6 4.6 0 0 1 17 22 Z"
                  fill="url(#santa-cap-fur)"
                  className="dark:stroke-neutral-400"
                  strokeWidth="2.5"
                />
                {/* Pom-pom dangling from the tip */}
                <motion.path
                  d="M 96 30.4 A 2.2 2.2 0 0 1 99.6 31.7 A 2.2 2.2 0 0 1 101.5 35 A 2.2 2.2 0 0 1 100.8 38.8 A 2.2 2.2 0 0 1 97.9 41.3 A 2.2 2.2 0 0 1 94.1 41.3 A 2.2 2.2 0 0 1 91.2 38.8 A 2.2 2.2 0 0 1 90.5 35 A 2.2 2.2 0 0 1 92.4 31.7 A 2.2 2.2 0 0 1 96 30.4 Z"
                  fill="url(#santa-cap-fur)"
                  className="dark:stroke-neutral-400"
                  strokeWidth="2.5"
                  style={{ originX: 0.5, originY: 0 }}
                  initial={{ rotate: 0 }}
                  animate={
                    prefersReducedMotion
                      ? { rotate: 0 }
                      : { rotate: [0, 24, -14, 7, -3, 0] }
                  }
                  transition={{
                    duration: 1.1,
                    delay: s + 0.2,
                    ease: "easeOut",
                  }}
                />
              </motion.g>
            )}
            <motion.path
              d="M 32 38 Q 35 33 38 38"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: e, delay: s, ease: "easeOut" }}
            />
            <motion.path
              d="M 62 38 Q 65 33 68 38"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: e, delay: s, ease: "easeOut" }}
            />
            <motion.path
              d="M 25 58 Q 50 78 75 58"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: t, delay: u, ease: "easeOut" }}
            />
          </svg>
          <motion.p
            className="mt-6 text-3xl font-bold tracking-widest"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: w }}
          >
            {isSeasonal ? "Ho Ho Hi" : "Hi"}
          </motion.p>
        </div>
      )}
    </motion.div>
  );
};
