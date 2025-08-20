import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
// Temporarily disable error boundary to fix client-side environment issues
// import { ErrorBoundary } from "@/components/error-boundary";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: 'swap', // Better font loading performance
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "LeerLab - Interactieve Leeromgevingen met AI",
  description: "Transformeer je leercontent in interactieve leerervaringen met de kracht van AI. Maak flashcards, quizzen, theorie en meer.",
  keywords: "leerlab, onderwijs, AI, interactief leren, flashcards, quiz, educatie",
  authors: [{ name: "LeerLab Team" }],
  openGraph: {
    title: "LeerLab - Interactieve Leeromgevingen met AI",
    description: "Transformeer je leercontent in interactieve leerervaringen",
    type: "website",
    locale: "nl_NL",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="nl">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
