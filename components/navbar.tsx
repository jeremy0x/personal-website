"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { fadeInAnimation } from "@/utils/framerAnimations";
import { ThemeToggle } from "./theme-toggle";
import { usePathname } from "next/navigation";
import { useSeasonalTheme } from "@/utils/useSeasonalTheme";
import { SeasonalLogo } from "./seasonal-logo";
import { ChristmasLights } from "./christmas-lights";
import { CardFrost } from "./card-frost";

interface NavbarProps {
  animationDelay?: number;
}

export const Navbar = ({ animationDelay = 0.5 }: NavbarProps) => {
  const pathname = usePathname();
  const isSeasonal = useSeasonalTheme();

  return (
    <nav className="fixed inset-x-0 top-0 z-20 h-fit w-full transition-all duration-75">
      <div
        className={`relative overflow-hidden ${
          isSeasonal
            ? "border-b border-sky-200/40 bg-white/55 backdrop-blur-md dark:border-sky-100/10 dark:bg-neutral-950/35"
            : "bg-transparent backdrop-blur-sm"
        }`}
      >
        <CardFrost corner="top-left" seed={71} intensity="medium" />
        <CardFrost corner="top-right" seed={72} intensity="medium" />
        <motion.div
          {...fadeInAnimation}
          transition={{ delay: animationDelay, duration: 0.5 }}
          className="relative z-20 mx-auto flex flex-row justify-between p-4 uppercase sm:container sm:p-6"
        >
        <Link href="/" title="Home">
          <motion.div
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
            className="inline-block"
          >
            {isSeasonal ? (
              <SeasonalLogo className="h-8 w-auto sm:h-9" />
            ) : (
              <Image
                src="/logo-icon.svg"
                alt="Jeremiah Aworetan logo"
                width={32}
                height={32}
                className="h-7 w-7 invert sm:h-8 sm:w-8 dark:invert-0"
                priority
              />
            )}
          </motion.div>
        </Link>

        <div className="flex flex-row items-center justify-between gap-8 text-sm font-medium tracking-wider sm:gap-16">
          <NavLink href="/projects" isActive={pathname === "/projects"}>
            Projects
          </NavLink>
          <NavLink href="/contact" isActive={pathname === "/contact"}>
            Contact
          </NavLink>
          <ThemeToggle />
        </div>
        </motion.div>
      </div>
      {isSeasonal && <ChristmasLights />}
    </nav>
  );
};

interface NavLinkProps {
  href: string;
  children: React.ReactNode;
  isActive?: boolean;
}

const NavLink = ({ href, children, isActive }: NavLinkProps) => {
  return (
    <Link href={href} aria-current={isActive ? "page" : undefined}>
      <motion.div
        className="group relative"
        whileHover="hover"
        whileFocus="hover"
      >
        <span
          className={`text-xs transition-all duration-300 sm:text-sm ${
            isActive
              ? "text-neutral-950 dark:text-white"
              : "text-gray-600 group-hover:text-neutral-950 dark:text-gray-400 dark:group-hover:text-white"
          }`}
        >
          {children}
        </span>
        <motion.div
          className="absolute -bottom-1 left-0 h-0.5 w-full bg-neutral-400 transition-all duration-300"
          initial={{ scaleX: 0 }}
          variants={{
            hover: { scaleX: 1, originX: 0 },
          }}
          transition={{ duration: 0.3 }}
        />
      </motion.div>
    </Link>
  );
};
