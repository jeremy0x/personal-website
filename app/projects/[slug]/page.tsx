import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BiArrowBack,
  BiLinkExternal,
  BiLogoGithub,
} from "react-icons/bi";
import { BsArrowLeft, BsArrowRight } from "react-icons/bs";

import { CardFrost } from "@/components/card-frost";
import { getProjectBySlug, projectsData } from "@/data/projects";

const BASE_URL = "https://www.jeremy0x.dev";

export const dynamicParams = false;

export function generateStaticParams() {
  return projectsData.map((project) => ({
    slug: project.slug,
  }));
}

function formatHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {};
  }

  const title = `${project.name} — ${project.category} | Jeremiah Aworetan`;
  const description = project.detailedDescription ?? project.description;
  const canonicalUrl = `${BASE_URL}/projects/${project.slug}`;
  const ogImageUrl = `${BASE_URL}${project.imageSrc}`;

  return {
    title,
    description,
    keywords: [project.name, project.category, "Jeremiah Aworetan", ...project.stack],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "Jeremiah Aworetan",
      locale: "en_US",
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${project.name} interface preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@thejeremy0x",
      creator: "@thejeremy0x",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const index = projectsData.findIndex((item) => item.slug === slug);

  if (index === -1) {
    notFound();
  }

  const project = projectsData[index];
  const prevProject =
    projectsData[(index - 1 + projectsData.length) % projectsData.length];
  const nextProject = projectsData[(index + 1) % projectsData.length];

  const pageUrl = `${BASE_URL}/projects/${project.slug}`;
  const fullOverview = project.detailedDescription ?? project.description;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${pageUrl}/#work`,
        name: project.name,
        description: fullOverview,
        url: pageUrl,
        image: `${BASE_URL}${project.imageSrc}`,
        author: { "@id": `${BASE_URL}/#person` },
        keywords: project.stack.join(", "),
        sameAs: [
          project.link,
          ...(project.githubLink ? [project.githubLink] : []),
        ],
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: BASE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Projects",
            item: `${BASE_URL}/projects`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.name,
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className="min-h-dvh pt-28 pb-24 text-neutral-900 sm:pt-36 dark:text-neutral-100">
        <article className="mx-auto w-full max-w-5xl px-6 sm:px-8">
          {/* Top navigation row */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200/80 pb-4 dark:border-neutral-800/80">
            <Link
              href="/projects"
              className="group inline-flex min-h-[44px] items-center gap-2 text-xs font-medium tracking-wider text-neutral-600 uppercase transition-colors hover:text-neutral-950 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none dark:text-neutral-400 dark:hover:text-white"
            >
              <BiArrowBack
                className="text-base transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>All Projects</span>
            </Link>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400"
            >
              <Link
                href="/"
                className="transition-colors hover:text-neutral-900 dark:hover:text-white"
              >
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <Link
                href="/projects"
                className="transition-colors hover:text-neutral-900 dark:hover:text-white"
              >
                Projects
              </Link>
              <span aria-hidden="true">/</span>
              <span
                aria-current="page"
                className="font-medium text-neutral-900 dark:text-neutral-100"
              >
                {project.name}
              </span>
            </nav>
          </div>

          {/* Editorial Hero Header */}
          <header className="space-y-6">
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
              <span>{project.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(projectsData.length).padStart(2, "0")}
              </span>
            </div>

            <h1 className="text-4xl font-black tracking-tight text-neutral-950 sm:text-5xl lg:text-6xl dark:text-white">
              {project.name}
            </h1>

            <p className="max-w-2xl text-lg leading-relaxed text-neutral-600 sm:text-xl dark:text-neutral-400">
              {project.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-neutral-800 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              >
                <span>Visit Live Site</span>
                <BiLinkExternal className="text-base" aria-hidden="true" />
              </a>

              {project.githubLink && (
                <a
                  href={project.githubLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-neutral-300 bg-white/80 px-6 py-2.5 text-sm font-medium text-neutral-900 transition-all duration-200 hover:border-neutral-400 hover:bg-neutral-100 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-neutral-100 dark:hover:border-neutral-500 dark:hover:bg-neutral-800"
                >
                  <BiLogoGithub className="text-lg" aria-hidden="true" />
                  <span>View Source</span>
                </a>
              )}
            </div>
          </header>

          {/* Hero Visual Frame */}
          <div className="mt-10 sm:mt-12">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900">
              <Image
                src={project.imageSrc}
                alt={`${project.name} interface preview`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 960px"
                className="object-cover object-top"
              />
            </div>
          </div>

          {/* 12-Column Editorial Body */}
          <div className="mt-14 grid gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="space-y-12 lg:col-span-8">
              <section aria-labelledby="overview-heading" className="space-y-4">
                <h2
                  id="overview-heading"
                  className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400"
                >
                  Overview
                </h2>
                <p className="max-w-[65ch] text-base leading-relaxed text-neutral-700 sm:text-lg dark:text-neutral-300">
                  {fullOverview}
                </p>
              </section>

              <section
                aria-labelledby="highlights-heading"
                className="space-y-5 border-t border-neutral-200/80 pt-10 dark:border-neutral-800/80"
              >
                <h2
                  id="highlights-heading"
                  className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400"
                >
                  Key Highlights
                </h2>
                <ul className="space-y-4">
                  {project.highlights.map((highlight, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-4 text-base leading-relaxed text-neutral-700 dark:text-neutral-300"
                    >
                      <span
                        className="mt-2.5 h-px w-4 shrink-0 bg-neutral-400 dark:bg-neutral-600"
                        aria-hidden="true"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Metadata Specification Rail */}
            <div className="lg:col-span-4">
              <aside className="relative overflow-hidden rounded-2xl border border-neutral-200/80 bg-neutral-50/75 p-6 backdrop-blur-sm lg:sticky lg:top-32 dark:border-neutral-800/80 dark:bg-neutral-900/65">
                <CardFrost
                  corner="bottom-right"
                  seed={index + 31}
                  intensity="subtle"
                />
                <div className="relative z-20 space-y-6">
                  <div>
                    <h2 className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
                      Role
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {project.role}
                    </p>
                  </div>

                  <div className="border-t border-neutral-200/70 pt-5 dark:border-neutral-800/80">
                    <h2 className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
                      Category
                    </h2>
                    <p className="mt-1.5 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                      {project.category}
                    </p>
                  </div>

                  <div className="border-t border-neutral-200/70 pt-5 dark:border-neutral-800/80">
                    <h2 className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
                      Tech Stack
                    </h2>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {project.stack.map((tech, idx) => (
                        <li
                          key={tech}
                          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-neutral-800 dark:border-neutral-700/80 dark:bg-neutral-800/70 dark:text-neutral-200"
                        >
                          {project.logos[idx] && (
                            <span
                              className="flex items-center text-sm text-neutral-600 dark:text-neutral-300"
                              aria-hidden="true"
                            >
                              {project.logos[idx]}
                            </span>
                          )}
                          <span>{tech}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="border-t border-neutral-200/70 pt-5 dark:border-neutral-800/80">
                    <h2 className="text-xs font-semibold tracking-widest text-neutral-500 uppercase dark:text-neutral-400">
                      Links
                    </h2>
                    <div className="mt-2.5 flex flex-col gap-2">
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-between rounded-lg border border-neutral-200/80 bg-white/70 px-3.5 py-2 text-xs font-medium text-neutral-800 transition-colors hover:border-neutral-400 hover:text-neutral-950 dark:border-neutral-700/70 dark:bg-neutral-800/50 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:text-white"
                      >
                        <span className="truncate">
                          {formatHostname(project.link)}
                        </span>
                        <BiLinkExternal
                          className="ml-2 shrink-0 text-sm"
                          aria-hidden="true"
                        />
                      </a>

                      {project.githubLink && (
                        <a
                          href={project.githubLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center justify-between rounded-lg border border-neutral-200/80 bg-white/70 px-3.5 py-2 text-xs font-medium text-neutral-800 transition-colors hover:border-neutral-400 hover:text-neutral-950 dark:border-neutral-700/70 dark:bg-neutral-800/50 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:text-white"
                        >
                          <span className="truncate">GitHub Repository</span>
                          <BiLogoGithub
                            className="ml-2 shrink-0 text-base"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>

          {/* Prev / Next Navigation */}
          <nav
            aria-label="Project pagination"
            className="mt-16 grid gap-4 border-t border-neutral-200/80 pt-10 sm:grid-cols-2 dark:border-neutral-800/80"
          >
            <Link
              href={`/projects/${prevProject.slug}`}
              className="group flex min-h-[44px] flex-col justify-center rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none dark:border-neutral-800/80 dark:bg-neutral-900/50 dark:hover:border-neutral-600"
            >
              <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
                <BsArrowLeft
                  className="transition-transform duration-200 group-hover:-translate-x-0.5"
                  aria-hidden="true"
                />
                <span>Previous Project</span>
              </span>
              <span className="mt-1.5 text-base font-bold text-neutral-900 dark:text-neutral-100">
                {prevProject.name}
              </span>
            </Link>

            <Link
              href={`/projects/${nextProject.slug}`}
              className="group flex min-h-[44px] flex-col items-end justify-center rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-5 text-right transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:outline-none dark:border-neutral-800/80 dark:bg-neutral-900/50 dark:hover:border-neutral-600"
            >
              <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wider text-neutral-500 uppercase dark:text-neutral-400">
                <span>Next Project</span>
                <BsArrowRight
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
              <span className="mt-1.5 text-base font-bold text-neutral-900 dark:text-neutral-100">
                {nextProject.name}
              </span>
            </Link>
          </nav>
        </article>
      </main>
    </>
  );
}
