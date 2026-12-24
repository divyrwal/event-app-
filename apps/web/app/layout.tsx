import type { Metadata, Viewport } from 'next';
import './globals.css';
import { IosInstallPrompt } from '@/components/IosInstallPrompt';

export const metadata: Metadata = {
  title: "AIU North Zone VC Meet 2026–27 · Delegate PWA & Command Portal",
  description:
    "Official Delegate PWA and Integral University Command Portal for the AIU North Zone Vice Chancellor's Meet 2026–27, Lucknow.",
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'AIU VC Meet',
  },
  icons: {
    icon: '/assets/aiu-logo.png',
    apple: '/assets/aiu-logo.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0e2a52',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink">
        {children}
        <IosInstallPrompt />
      </body>
    </html>
  );
}
