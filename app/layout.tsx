import type { Metadata } from "next";
import { Special_Elite, Cormorant_SC } from "next/font/google";
import "./globals.css";

const bodyFont = Special_Elite({
  variable: "--font-body",
  subsets: ["latin"],
  weight: "400",
});

const titleFont = Cormorant_SC({
  variable: "--font-title",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Nostalgic Pinboard",
  description: "A nostalgic cardboard poster where you can pin and arrange memory photos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${bodyFont.variable} ${titleFont.variable}`}>
        {children}
      </body>
    </html>
  );
}
