"use client";

import { Suspense, useEffect } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";

import { fadeInAnimation } from "@/utils/framerAnimations";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";
import { ChristmasAudio } from "./christmas-audio";
import { Navbar } from "./navbar";
import { Preloader } from "./preloader";
import { SnowShedOverlay } from "./snow-shed-overlay";
import { Socials } from "./socials";
const ParticlesComponent = dynamic(() => import("@/components/particles"), {
  ssr: false,
});

export const AppShell = () => {
  const pathname = usePathname();
  const showSocials = pathname !== "/projects";
  const isSeasonal = useSeasonalTheme();

  useEffect(() => {
    if (isSeasonal) {
      document.documentElement.dataset.seasonal = "true";
    } else {
      delete document.documentElement.dataset.seasonal;
    }

    return () => {
      delete document.documentElement.dataset.seasonal;
    };
  }, [isSeasonal]);

  return (
    <>
      <Preloader />
      <Suspense fallback={null}>
        <Navbar animationDelay={0.2} />
      </Suspense>
      {showSocials && <Socials />}
      <motion.div
        className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
        {...fadeInAnimation}
      >
        <Suspense fallback={null}>
          <ParticlesComponent id="tsparticles" />
        </Suspense>
      </motion.div>
      {isSeasonal && <SnowShedOverlay />}
      {isSeasonal && <ChristmasAudio />}
    </>
  );
};
