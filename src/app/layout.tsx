import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://github.com/kingjethro999/renv";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Renv: private, Git-style environment variables",
    template: "%s · Renv",
  },
  description:
    "Renv is a zero-knowledge home for environment variables and configuration files. Git-style branches, environments, commits, and pull requests encrypted on your device so the server stores ciphertext only.",
  keywords: [
    "environment variables",
    "secrets management",
    "zero-knowledge encryption",
    "configuration management",
    "devops",
    "cli",
  ],
  authors: [{ name: "King Jethro", url: "https://github.com/kingjethro999" }],
  openGraph: {
    type: "website",
    siteName: "Renv",
    title: "Renv: private, Git-style environment variables",
    description:
      "Stop pasting production secrets into chat. Renv versions and encrypts environment variables like code.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Renv: private, Git-style environment variables",
    description:
      "Stop pasting production secrets into chat. Renv versions and encrypts environment variables like code.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
