"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FiVolume2, FiVolumeX } from "react-icons/fi";
import { fadeInAnimation } from "@/utils/framerAnimations";

const AUDIO_MUTED_KEY = "seasonalAudioMuted";
const TARGET_VOLUME = 0.08;
const TRACK_CREDIT = "Cozy Fireplace by Purrple Cat (CC BY 4.0)";

export const ChristmasAudio = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rampRafRef = useRef(0);
  const mutedRef = useRef(false);

  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const cancelRamp = useCallback(() => {
    if (rampRafRef.current) {
      cancelAnimationFrame(rampRafRef.current);
      rampRafRef.current = 0;
    }
  }, []);

  const rampVolume = useCallback(
    (target: number, durationMs: number, onDone?: () => void) => {
      const audio = audioRef.current;
      if (!audio) return;
      cancelRamp();

      const startVol = audio.volume;
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
        if (t < 1) {
          rampRafRef.current = requestAnimationFrame(step);
        } else {
          rampRafRef.current = 0;
          onDone?.();
        }
      };

      rampRafRef.current = requestAnimationFrame(step);
    },
    [cancelRamp],
  );

  const startPlayback = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || mutedRef.current) return false;
    try {
      audio.volume = 0;
      await audio.play();
      rampVolume(TARGET_VOLUME, 900);
      return true;
    } catch {
      return false;
    }
  }, [rampVolume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let storedMuted = false;
    try {
      storedMuted = localStorage.getItem(AUDIO_MUTED_KEY) === "true";
    } catch {}

    mutedRef.current = storedMuted;
    if (storedMuted) {
      queueMicrotask(() => setIsMuted(true));
      return;
    }

    let cleanedUp = false;
    let unlockBound = false;

    const removeUnlockListeners = () => {
      if (!unlockBound) return;
      unlockBound = false;
      window.removeEventListener("pointerdown", handleFirstInteraction);
      window.removeEventListener("keydown", handleFirstInteraction);
    };

    const handleFirstInteraction = (e: Event) => {
      if (cleanedUp || mutedRef.current) {
        removeUnlockListeners();
        return;
      }
      if (
        e.target instanceof Node &&
        buttonRef.current?.contains(e.target)
      ) {
        return;
      }
      removeUnlockListeners();
      void startPlayback();
    };

    const init = async () => {
      const started = await startPlayback();
      if (!started && !cleanedUp && !mutedRef.current) {
        unlockBound = true;
        window.addEventListener("pointerdown", handleFirstInteraction, {
          passive: true,
        });
        window.addEventListener("keydown", handleFirstInteraction, {
          passive: true,
        });
      }
    };

    void init();

    return () => {
      cleanedUp = true;
      removeUnlockListeners();
      cancelRamp();
      audio.pause();
    };
  }, [startPlayback, cancelRamp]);

  const handleToggle = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!isMuted && isPlaying) {
      mutedRef.current = true;
      setIsMuted(true);
      try {
        localStorage.setItem(AUDIO_MUTED_KEY, "true");
      } catch {}
      rampVolume(0, 280, () => {
        audio.pause();
      });
      return;
    }

    mutedRef.current = false;
    setIsMuted(false);
    try {
      localStorage.setItem(AUDIO_MUTED_KEY, "false");
    } catch {}
    void startPlayback();
  };

  const isAudioOn = !isMuted && isPlaying;
  const label = isAudioOn
    ? `Mute holiday lofi — ${TRACK_CREDIT}`
    : `Play holiday lofi — ${TRACK_CREDIT}`;

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio/lofi-christmas.mp3"
        loop
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />
      <motion.div
        className="pointer-events-none fixed inset-x-0 bottom-6 z-20"
        {...fadeInAnimation}
      >
        <div className="mx-auto flex w-full justify-end pr-4 sm:container sm:pr-6">
          <motion.button
            ref={buttonRef}
            type="button"
            onClick={handleToggle}
            whileTap={{ scale: 0.94 }}
            aria-label={label}
            title={label}
            className="pointer-events-auto flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-neutral-300/70 bg-white/75 text-neutral-700 shadow-xs backdrop-blur-md transition-colors hover:border-neutral-400 hover:text-neutral-950 dark:border-white/15 dark:bg-neutral-900/75 dark:text-neutral-300 dark:hover:border-white/30 dark:hover:text-white"
          >
            {isAudioOn ? (
              <FiVolume2 className="h-4 w-4" />
            ) : (
              <FiVolumeX className="h-4 w-4" />
            )}
          </motion.button>
        </div>
      </motion.div>
    </>
  );
};
