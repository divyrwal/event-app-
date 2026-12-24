'use client';

import { useEffect, useState } from 'react';
import { Share, PlusSquare, X } from 'lucide-react';

const DISMISS_KEY = 'ios-install-prompt-dismissed';

export function IosInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const ua = window.navigator.userAgent;
    const isIos =
      /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    const isStandalone =
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia('(display-mode: standalone)').matches;

    const isDismissed = window.localStorage.getItem(DISMISS_KEY) === '1';

    if (isIos && !isStandalone && !isDismissed) {
      setVisible(true);
    }
  }, []);

  if (!visible) {
    return (
      <button
        type="button"
        onClick={shareApp}
        aria-label="Share or save app"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-slate-800 active:scale-95"
      >
        <Share className="h-3.5 w-3.5" />
        {copied ? 'Link Copied' : 'Share App'}
      </button>
    );
  }

  const dismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, '1');
    setVisible(false);
  };

  const shareApp = async () => {
    const shareData = {
      title: 'AIU VC Meet',
      text: 'Open AIU North Zone VC Meet 2026–27 in Safari and tap Share → Add to Home Screen.',
      url: window.location.origin,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled share sheet
      }
      return;
    }

    await navigator.clipboard.writeText(window.location.origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-label="Install app on iOS"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-start gap-3">
        <img
          src="/assets/aiu-logo.png"
          alt="AIU VC Meet"
          className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-contain p-1"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-900">Install AIU VC Meet</p>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss install prompt"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Save this app to your iPhone Home Screen for quick access:
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-800">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
              1. Tap <Share className="h-3.5 w-3.5 text-blue-600" /> Share
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
              2. Tap <PlusSquare className="h-3.5 w-3.5 text-slate-700" /> Add to Home Screen
            </span>
            <button
              type="button"
              onClick={shareApp}
              className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-white hover:bg-blue-700"
            >
              <Share className="h-3.5 w-3.5" />
              {copied ? 'Link Copied' : 'Share App'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
