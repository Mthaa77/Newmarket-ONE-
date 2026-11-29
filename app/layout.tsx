import type { Metadata } from 'next';
import { Outfit, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import { AppProvider } from '@/lib/store';
import { AppShell } from '@/components/shell/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import './globals.css';

const fontDisplay = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const fontSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'NEWMARKET ONE — Connected Retail Intelligence',
  description:
    'Proposed enterprise retail-property operations prototype for Mall at Newmarket, Alberton (Carter Retail OS by Kabelo Kadiaka & Sihle Makama).',
  openGraph: {
    title: 'NEWMARKET ONE — Connected Retail Intelligence',
    description:
      'Interactive concept demonstration for Mall at Newmarket, Alberton, South Africa.',
    type: 'website',
    url: 'https://newmarket-one.vercel.app',
    images: [{ url: 'https://newmarket-one.vercel.app/newmarket-one-share.jpg', width: 1200, height: 630, alt: 'Newmarket ONE — Connected Retail Intelligence' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['https://newmarket-one.vercel.app/newmarket-one-share.jpg'],
    title: 'NEWMARKET ONE — Connected Retail Intelligence',
    description:
      'Interactive concept demonstration for Mall at Newmarket, Alberton, South Africa.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-ZA"
      className={`dark ${fontDisplay.variable} ${fontSans.variable} ${fontMono.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased min-h-screen" suppressHydrationWarning>
        <ErrorBoundary>
          <AppProvider>
            <AppShell>{children}</AppShell>
          </AppProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
