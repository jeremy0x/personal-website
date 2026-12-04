"use client";
import Image from "next/image";
import type { CSSProperties } from "react";
import { useState, useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";

import { CardFrost } from "@/components/card-frost";
import { CardSnowCap } from "@/components/card-snow-cap";
import { ProjectModal } from "@/components/project-modal";
import type { ProjectData } from "@/data/projects";
import { projectsData } from "@/data/projects";
import { getOptimizedImageUrl } from "@/utils/image";
import { useMediaQuery } from "@/utils/useMediaQuery";

import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-coverflow";
import "swiper/css/effect-cube";
import "swiper/css/navigation";
import type { Swiper as SwiperType } from "swiper";
import { Swiper, SwiperSlide } from "swiper/react";
import {
  EffectCoverflow,
  EffectCube,
  Pagination,
  Navigation,
} from "swiper/modules";

import { ImSpinner9 } from "react-icons/im";

const BLUR_DATA_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect width='100%25' height='100%25' fill='%23333'/%3E%3C/svg%3E";

export default function Projects() {
  const [swiper, setSwiper] = useState<SwiperType | null>(null);
  const [readyEffect, setReadyEffect] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedProject, setSelectedProject] = useState<ProjectData | null>(
    null,
  );
  const [dragShedSignal, setDragShedSignal] = useState(0);
  const [dragShedVx, setDragShedVx] = useState(0);
  const lastTouchXRef = useRef<number | null>(null);
  const lastShedAtRef = useRef(0);
  const isMobile = useMediaQuery("(max-width: 639px)");
  const effect = isMobile ? "cube" : "coverflow";
  const carouselReady = readyEffect === effect;

  const handleSwiperInit = useCallback((instance: SwiperType) => {
    setSwiper(instance);
    // reveal after Swiper's first layout pass
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        setReadyEffect(instance.params.effect ?? null),
      ),
    );
  }, []);

  const handleSlideClick = (index: number) => {
    if (swiper) {
      swiper.slideTo(index);
    }
  };

  const handleProjectClick = (project: ProjectData) => {
    setSelectedProject(project);
  };

  const handleCloseModal = useCallback(() => {
    setSelectedProject(null);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" && swiper) {
        swiper.slidePrev();
      } else if (e.key === "ArrowRight" && swiper) {
        swiper.slideNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [swiper]);

  return (
    <>
      {!carouselReady && (
        <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center px-4 pt-20">
          <div className="flex aspect-square w-[min(560px,64dvh)] max-w-[calc(100vw-2.5rem)] animate-pulse items-center justify-center rounded-2xl border border-black/10 bg-black/5 dark:border-white/15 dark:bg-white/5">
            <ImSpinner9 className="animate-spin text-4xl" />
          </div>
        </div>
      )}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: carouselReady ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className="w-full"
      >
        <Swiper
          key={effect}
          effect={effect}
          grabCursor={true}
          centeredSlides={true}
          slidesPerView={isMobile ? 1 : "auto"}
          observer={true}
          observeParents={true}
          coverflowEffect={{
            rotate: 50,
            stretch: 0,
            depth: 100,
            modifier: 1,
            slideShadows: true,
          }}
          cubeEffect={{
            shadow: true,
            slideShadows: true,
            shadowOffset: 20,
            shadowScale: 0.94,
          }}
          pagination={{
            clickable: true,
            dynamicBullets: true,
            dynamicMainBullets: 3,
          }}
          navigation={true}
          modules={[EffectCoverflow, EffectCube, Pagination, Navigation]}
          spaceBetween={20}
          className="mySwiper"
          onSwiper={handleSwiperInit}
          onSlideChange={(s) => setActiveIndex(s.activeIndex)}
          onSliderMove={(s) => {
            const now = performance.now();
            const currentX = s.touches.currentX;
            const prevX = lastTouchXRef.current ?? currentX;
            lastTouchXRef.current = currentX;
            if (now - lastShedAtRef.current < 110) return;
            lastShedAtRef.current = now;
            const vx = Math.max(-5, Math.min(5, (currentX - prevX) * 0.22));
            setDragShedVx(vx);
            setDragShedSignal((prev) => prev + 1);
          }}
          onTouchEnd={() => {
            lastTouchXRef.current = null;
          }}
          onSlideChangeTransitionStart={(s) => {
            const now = performance.now();
            if (now - lastShedAtRef.current < 140) return;
            lastShedAtRef.current = now;
            setDragShedVx(s.activeIndex >= activeIndex ? -2.2 : 2.2);
            setDragShedSignal((prev) => prev + 1);
          }}
          style={{ "--swiper-navigation-size": "25px" } as CSSProperties}
        >
          {projectsData.map((project, index) => (
            <SwiperSlide
              key={index}
              onClick={() => handleSlideClick(index)}
              style={isMobile ? { width: "100%" } : undefined}
            >
              <ProjectCard
                project={project}
                index={index}
                isActive={index === activeIndex}
                shedSignal={index === activeIndex ? dragShedSignal : 0}
                shedVx={dragShedVx}
                onClick={() => handleProjectClick(project)}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      </motion.div>

      <ProjectModal project={selectedProject} onClose={handleCloseModal} />
    </>
  );
}

interface ProjectCardProps {
  project: ProjectData;
  index: number;
  isActive: boolean;
  shedSignal: number;
  shedVx: number;
  onClick: () => void;
}

function ProjectCard({
  project,
  index,
  isActive,
  shedSignal,
  shedVx,
  onClick,
}: ProjectCardProps) {
  const { name, description, logos, imageSrc, videoSrc } = project;
  const [isLoading, setIsLoading] = useState(true);

  return (
    <div
      className="relative mx-auto aspect-square h-[min(560px,64dvh)] w-[min(560px,64dvh)] rounded-2xl max-md:h-auto max-md:w-[calc(100vw-2.5rem)] max-md:max-w-[520px]"
      onClick={onClick}
    >
      <CardSnowCap
        variant="project"
        seed={index}
        shedSignal={shedSignal}
        shedVx={shedVx}
      />
      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-black/10 dark:border-white/15">
        <div className="relative h-full w-full cursor-pointer">
        {isLoading && (
          <div className="absolute top-0 left-0 z-10 flex h-full w-full items-center justify-center">
            <ImSpinner9 className="animate-spin text-4xl" />
          </div>
        )}
        {videoSrc && isActive ? (
          <video
            src={videoSrc}
            poster={getOptimizedImageUrl(imageSrc, 575, 575)}
            width={575}
            height={575}
            autoPlay
            muted
            loop
            playsInline
            onLoadStart={() => setIsLoading(true)}
            onWaiting={() => setIsLoading(true)}
            onPlaying={() => setIsLoading(false)}
            className="h-full w-full rounded-2xl bg-black/30 object-cover"
          />
        ) : (
          <Image
            alt={`${name} screenshot`}
            width={575}
            height={575}
            src={getOptimizedImageUrl(imageSrc, 575, 575)}
            priority={index === 0}
            sizes="(min-width: 1024px) 575px, 100vw"
            fetchPriority={index === 0 ? "high" : "auto"}
            placeholder="blur"
            blurDataURL={BLUR_DATA_URL}
            onLoad={() => setIsLoading(false)}
            className="h-full w-full rounded-2xl bg-black/30 object-cover transition-all"
          />
        )}
      </div>

      <div className="absolute top-0 right-0 bottom-0 left-0 w-full cursor-pointer rounded-2xl bg-white/10 opacity-40 transition-opacity duration-500 sm:opacity-100 sm:hover:opacity-20 dark:bg-black/40" />

      <div className="absolute bottom-0 left-0 w-full rounded-2xl p-2">
        <div className="relative flex w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border border-black/10 bg-white/80 px-2 py-4 text-center backdrop-blur-xs dark:border-white/15 dark:bg-black/60">
          <CardFrost corner="bottom-right" seed={index + 10} intensity="medium" />
          <p className="relative z-20 text-sm font-medium sm:text-base">{description}</p>
          <div className="relative z-20 flex items-center gap-4 text-2xl">{logos}</div>
        </div>
      </div>
      </div>
    </div>
  );
}
