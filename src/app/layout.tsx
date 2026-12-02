import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ProgressProvider } from "@/lib/store";
import { Nav } from "@/components/Nav";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Algdat Trainer",
  description: "Practise and track mastery of running times for TDT4120 Algoritmer og datastrukturer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <ProgressProvider>
          <Nav />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10">{children}</main>
          <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-muted">
            Based on the TDT4120 pensumhefte (2026) and CLRS, 4th ed. Progress is stored in this browser. Exam-style questions are inspired by past TDT4120 exams.
          </footer>
        </ProgressProvider>
      </body>
    </html>
  );
}
