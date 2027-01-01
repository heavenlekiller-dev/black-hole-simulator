import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Mono, Syne } from "next/font/google";
import "./globals.css";

const body = Space_Grotesk({
  variable: "--font-body",
  subsets: ["latin"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
});

const display = Syne({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Photon Sphere — Black Hole Observatory",
  description:
    "Interactive real-time Kerr black hole observatory with relativistic accretion disk, Doppler beaming, gravitational lensing, and Grok physics chat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${body.variable} ${mono.variable} ${display.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
