import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { BrandIntro } from '@/components/brand/brand-intro';
import { Providers } from '@/components/providers';
import { APP_NAME, TAGLINE } from '@/lib/constants';
import './globals.css';

// Same typefaces as the mobile app (SIL OFL, bundled in src/fonts).
const inter = localFont({
  src: [
    { path: '../fonts/Inter-Regular.ttf', weight: '400', style: 'normal' },
    { path: '../fonts/Inter-Medium.ttf', weight: '500', style: 'normal' },
    { path: '../fonts/Inter-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: '../fonts/Inter-Bold.ttf', weight: '700', style: 'normal' },
    { path: '../fonts/Inter-ExtraBold.ttf', weight: '800', style: 'normal' },
  ],
  variable: '--font-inter',
  display: 'swap',
});

const archivo = localFont({
  src: [
    { path: '../fonts/Archivo-Bold.ttf', weight: '700', style: 'normal' },
    { path: '../fonts/Archivo-ExtraBold.ttf', weight: '800', style: 'normal' },
  ],
  variable: '--font-archivo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${TAGLINE}`, template: `%s · ${APP_NAME}` },
  description: 'Genuine OEM and quality aftermarket two-wheeler spare parts. Pick your bike, browse by assembly and diagram plate, check fitment and order.',
  applicationName: APP_NAME,
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0A0A0B' },
    { media: '(prefers-color-scheme: dark)', color: '#111113' },
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${archivo.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full bg-background font-sans text-foreground">
        <BrandIntro />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
