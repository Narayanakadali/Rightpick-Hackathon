import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { StatusPill } from "@/components/StatusPill";
import { ThemeToggle } from "@/components/ThemeToggle";

// Applies the saved theme before first paint, so there is no flash of the wrong theme.
const THEME_SCRIPT = `try{var t=localStorage.getItem("rightpick-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export const metadata: Metadata = {
  title: "RightPick — AI model routing",
  description: "Two AI evaluators decide which model should run each task.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <header className="sticky top-0 z-10 border-b border-line bg-bg/85 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-5 md:gap-6">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-gradient-to-br from-accent to-violet font-mono text-[13px] font-bold text-white">
                R
              </span>
              <span className="text-[15px] font-semibold tracking-tight">RightPick</span>
            </Link>
            <nav className="flex min-w-0 items-center gap-1 overflow-x-auto whitespace-nowrap text-[13.5px]">
              <Link href="/" className="rounded-md px-3 py-1.5 text-muted hover:bg-ink/5 hover:text-ink">
                Overview
              </Link>
              <Link href="/playground" className="rounded-md px-3 py-1.5 text-muted hover:bg-ink/5 hover:text-ink">
                Playground
              </Link>
              <Link href="/how-it-works" className="rounded-md px-3 py-1.5 text-muted hover:bg-ink/5 hover:text-ink">
                How it works
              </Link>
              <Link href="/models" className="rounded-md px-3 py-1.5 text-muted hover:bg-ink/5 hover:text-ink">
                Models
              </Link>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <div className="hidden sm:block">
                <StatusPill />
              </div>
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-5 py-8">{children}</main>
      </body>
    </html>
  );
}
