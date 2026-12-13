import { useState, type ReactNode } from "react";
import Sidebar from "./Sidebar";

type AppLayoutProps = {
  children: ReactNode;
};

export default function AppLayout({ children }: AppLayoutProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-screen w-full bg-[var(--color-cream)]">
      {/* Desktop / tablet sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-cream-dim)] px-4 py-3 md:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-tan-dark)] font-[var(--font-serif)] text-xs text-[var(--color-cream)]">
            M
          </div>
          <span className="font-[var(--font-serif)] text-sm text-[var(--color-ink)]">
            MentorMind AI
          </span>
        </div>
        <button
          type="button"
          aria-label="Open navigation"
          onClick={() => setMobileNavOpen(true)}
          className="flex h-8 w-8 flex-col items-center justify-center gap-1 rounded-md border border-[var(--color-border)]"
        >
          <span className="h-px w-4 bg-[var(--color-ink)]" />
          <span className="h-px w-4 bg-[var(--color-ink)]" />
          <span className="h-px w-4 bg-[var(--color-ink)]" />
        </button>
      </div>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full">
            <Sidebar onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 overflow-y-auto pt-14 md:pt-0">
        {children}
      </main>
    </div>
  );
}
