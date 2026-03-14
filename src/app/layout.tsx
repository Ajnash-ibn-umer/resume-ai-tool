import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "AI Resume Tailor | AJNASH.K",
  description:
    "Instantly tailor your resume to any job description using Gemini AI. Creates a new Google Doc copy with optimized, ATS-friendly content.",
  keywords: ["resume", "AI", "job description", "tailor", "ATS", "Google Docs"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased`}>{children}</body>
    </html>
  );
}
