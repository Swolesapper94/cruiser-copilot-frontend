import { BookOpenCheck } from "lucide-react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { Navigation } from "@/components/Navigation";
import { Disclaimer } from "@/components/Disclaimer";

export const metadata: Metadata = {
  title: "Cruiser Copilot",
  description:
    "Evidence-driven diagnostic assistant for Toyota Land Cruiser 70 and 80 Series diesel engines.",
};

export const viewport: Viewport = {
  themeColor: "#07080A",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto flex min-h-dvh w-full max-w-[1680px] flex-col px-2.5 pb-7 sm:px-6">
          <Navigation />
          <main className="flex-1">{children}</main>

          <Disclaimer />
          <Link
            href="/review"
            className="mt-3 self-end flex items-center gap-2 text-xs text-shop-muted hover:text-shop-text"
          >
            <BookOpenCheck size={14} /> Evidence review
          </Link>
        </div>
      </body>
    </html>
  );
}
