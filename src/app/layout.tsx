import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://github.com/kingjethro999/renv";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Renv — private, Git-style environment variables",
    template: "%s · Renv",
  },
  description:
    "Renv is a zero-knowledge home for environment variables and configuration files. Git-style branches, environments, commits, and pull requests — encrypted on your device, so the server never sees plaintext.",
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
    title: "Renv — private, Git-style environment variables",
    description:
      "Stop pasting production secrets into chat. Renv versions and encrypts environment variables like code.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Renv — private, Git-style environment variables",
    description:
      "Stop pasting production secrets into chat. Renv versions and encrypts environment variables like code.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${figtree.variable} ${bricolage.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
