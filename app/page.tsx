"use client";
import Link from "next/link";
import { BsArrowRight, BsFileEarmarkPdf } from "react-icons/bs";
import { motion, useReducedMotion } from "framer-motion";

import { Breadcrumbs } from "@/components/breadcrumbs";
import { SnowText } from "@/components/snow-text";
import { fadeInAnimation } from "@/utils/framerAnimations";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";

export default function Home() {
  const prefersReducedMotion = useReducedMotion();
  const isSeasonal = useSeasonalTheme();

  return (
    <>
      <Breadcrumbs items={[{ name: "Home", item: "/" }]} />
      <main className="relative text-neutral-900 uppercase dark:text-white">
        <div className="container mx-auto flex min-h-screen w-full items-center justify-center">
          <motion.div className="page-content" {...fadeInAnimation}>
            <div className="z-20 grid gap-2">
              <p className="z-10 text-xs font-medium tracking-widest text-neutral-600 sm:text-sm dark:text-gray-400">
                Hey, I&apos;m
              </p>

              <motion.h1 className="relative z-10 text-7xl font-black tracking-wide sm:text-9xl">
                <span className="relative inline-block leading-none">
                  <SnowText
                    text="JEREMY"
                    isSeasonal={isSeasonal}
                    className="text-neutral-900 dark:text-white"
                  />
                  {!prefersReducedMotion && (
                    <>
                      <motion.span
                        aria-hidden="true"
                        className={`absolute top-0 left-0 z-0 ${
                          isSeasonal
                            ? "text-emerald-500/80 dark:text-emerald-400/85"
                            : "text-blue-400"
                        }`}
                        initial={{ x: 0, y: 0 }}
                        animate={{ x: [-1, 1, -1], y: [1, -1, 1] }}
                        transition={{
                          repeat: Infinity,
                          duration: 2,
                          ease: "linear",
                        }}
                      >
                        JEREMY
                      </motion.span>
                      <motion.span
                        aria-hidden="true"
                        className={`absolute top-0 left-0 z-0 ${
                          isSeasonal
                            ? "text-red-500/85 dark:text-red-400/90"
                            : "text-red-400"
                        }`}
                        initial={{ x: 0, y: 0 }}
                        animate={{ x: [1, -1, 1], y: [-1, 1, -1] }}
                        transition={{
                          repeat: Infinity,
                          duration: 2,
                          ease: "linear",
                        }}
                      >
                        JEREMY
                      </motion.span>
                    </>
                  )}
                </span>
              </motion.h1>

              <p className="z-10 text-right text-sm font-semibold tracking-wider text-neutral-600 sm:text-lg dark:text-gray-400">
                a frontend engineer
              </p>

              <div className="mx-auto mt-10 flex w-full max-w-4xl items-center justify-between">
                <Link href="/projects">
                  <motion.div
                    className="group relative flex w-fit items-center gap-2"
                    whileHover="hover"
                    whileFocus="hover"
                  >
                    <BsArrowRight className="text-sm text-neutral-500 transition-colors group-hover:text-neutral-900 sm:text-lg dark:text-gray-500 dark:group-hover:text-white" />
                    <span className="relative">
                      <span className="text-xs font-medium tracking-wider text-neutral-500 uppercase transition-colors group-hover:text-neutral-900 sm:text-sm dark:text-gray-400 dark:group-hover:text-white">
                        View Projects
                      </span>
                      <motion.div
                        className="absolute bottom-0 left-0 h-px w-full bg-neutral-400"
                        initial={{ scaleX: 1 }}
                        variants={{
                          hover: { scaleX: 0 },
                        }}
                        transition={{ duration: 0.3 }}
                      />
                    </span>
                  </motion.div>
                </Link>

                <a
                  href="/Resume_JeremiahAworetan.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <motion.div
                    className="group relative flex w-fit items-center gap-2"
                    whileHover="hover"
                    whileFocus="hover"
                  >
                    <BsFileEarmarkPdf className="text-sm text-neutral-500 transition-colors group-hover:text-neutral-900 sm:text-lg dark:text-gray-500 dark:group-hover:text-white" />
                    <span className="relative">
                      <span className="text-xs font-medium tracking-wider text-neutral-500 uppercase transition-colors group-hover:text-neutral-900 sm:text-sm dark:text-gray-400 dark:group-hover:text-white">
                        Resume
                      </span>
                      <motion.div
                        className="absolute bottom-0 left-0 h-px w-full bg-neutral-400"
                        initial={{ scaleX: 1 }}
                        variants={{
                          hover: { scaleX: 0 },
                        }}
                        transition={{ duration: 0.3 }}
                      />
                    </span>
                  </motion.div>
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

    </>
  );
}
