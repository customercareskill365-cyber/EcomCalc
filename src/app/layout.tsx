import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { BottomNav, TopNavLinks } from "@/components/BottomNav";
import { InstallAppBanner, PwaRegistrar } from "@/components/PwaRegistrar";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "EcomCalc — Take-Home Profit Calculator for Indian Sellers",
    template: "%s | EcomCalc",
  },
  description:
    "Calculate real profit per order on Amazon.in, Flipkart, and Meesho with GST input credit, TCS/TDS, volumetric weight, and RTO risk — works offline.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "EcomCalc",
    statusBarStyle: "default",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-900/15 bg-white/88 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/"
                className="flex min-w-0 items-center gap-2.5 text-slate-900 no-underline"
              >
                <Image
                  src="/images/anime-logo.png"
                  alt=""
                  width={40}
                  height={40}
                  priority
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-900/20 object-cover shadow-[2px_2px_0px_rgba(15,23,42,0.2)]"
                />
                <div className="min-w-0">
                  <span className="block text-base font-extrabold leading-tight tracking-tight">
                    EcomCalc
                  </span>
                  <span className="block truncate text-[11px] font-medium text-slate-600">
                    Amazon · Flipkart · Meesho
                  </span>
                </div>
              </Link>
            </div>

            <TopNavLinks />

            <PwaRegistrar />
          </div>
        </header>

        <InstallAppBanner />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-[calc(6.25rem+env(safe-area-inset-bottom,0px))] pt-5 sm:px-6 sm:pb-12">
          {children}
        </main>

        <BottomNav />
      </body>
    </html>
  );
}
