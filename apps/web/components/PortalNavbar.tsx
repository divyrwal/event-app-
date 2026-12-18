'use client';

import { useEffect } from 'react';

export default function PortalNavbar() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-ink shadow-[0_6px_24px_rgba(0,0,0,0.22)]">
      <div className="flex w-full items-center justify-between gap-3 px-4 py-2.5 md:px-6">
        {/* Left Extreme: Integral University Logo */}
        <div className="flex flex-shrink-0 items-center">
          <img src="/assets/iul-logo-white.png" alt="Integral University" className="h-9 w-auto md:h-11" />
        </div>

        {/* Right Extreme: AIU North Zone Logo */}
        <div className="flex flex-shrink-0 items-center gap-3">
          <img src="/assets/aiu-logo-white.png" alt="Association of Indian Universities" className="h-9 w-auto object-contain md:h-10" />
          <span className="hidden leading-tight sm:block">
            <span className="block whitespace-nowrap text-[11.5px] font-bold tracking-[0.03em] text-white">
              AIU NORTH ZONE
            </span>
            <span className="block whitespace-nowrap text-[9.5px] uppercase tracking-[0.14em] text-white/60">
              VC Meet 2026–27
            </span>
          </span>
        </div>
      </div>
    </nav>
  );
}
