import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Contact Jeremiah Aworetan | Let’s Collaborate",
  description:
    "Get in touch with Jeremiah Aworetan for frontend engineering opportunities, collaborations, or speaking engagements.",
  openGraph: {
    title: "Contact Jeremiah Aworetan",
    description:
      "Reach out to Jeremiah for frontend engineering work, collaborations, or mentorship.",
    url: "https://www.jeremy0x.dev/contact",
    siteName: "Jeremiah Aworetan",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "https://www.jeremy0x.dev/thumbnail.jpg",
        width: 1200,
        height: 630,
        alt: "Jeremiah Aworetan — Frontend Engineer",
      },
    ],
  },
  alternates: {
    canonical: "https://www.jeremy0x.dev/contact",
  },
  twitter: {
    card: "summary_large_image",
    site: "@thejeremy0x",
    creator: "@thejeremy0x",
    title: "Contact Jeremiah Aworetan",
    description:
      "Send a message to Jeremiah Aworetan for engineering projects or partnerships.",
    images: [
      {
        url: "https://www.jeremy0x.dev/thumbnail.jpg",
        alt: "Jeremiah Aworetan — Frontend Engineer",
      },
    ],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ContactPage",
  "@id": "https://www.jeremy0x.dev/contact/#webpage",
  url: "https://www.jeremy0x.dev/contact",
  name: "Contact Jeremiah Aworetan",
  description:
    "Get in touch with Jeremiah Aworetan for frontend engineering opportunities, collaborations, or speaking engagements.",
  isPartOf: { "@id": "https://www.jeremy0x.dev/#website" },
};

export default function ContactLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}
