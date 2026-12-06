import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://auroradrift.app'),
  title: 'Aurora Drift: Expedição Boreal',
  description:
    'Arcade 2.5D de travessia no gelo: pule entre blocos, colete gelo, construa seu abrigo e sobreviva à aurora boreal.',
  applicationName: 'Aurora Drift',
  manifest: './manifest.json',
  icons: {
    icon: [
      { url: './favicon.ico', sizes: '32x32' },
      { url: './icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: './icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  openGraph: {
    title: 'Aurora Drift: Expedição Boreal',
    description:
      'Arcade 2.5D de travessia no gelo: colete 16 blocos, construa seu abrigo e sobreviva à aurora boreal.',
    type: 'website',
    images: [
      {
        url: './og-image.png',
        width: 1200,
        height: 630,
        alt: 'Aurora Drift: Expedição Boreal',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aurora Drift: Expedição Boreal',
    description: 'Arcade 2.5D de travessia no gelo.',
    images: ['./og-image.png'],
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#06121f',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="bg-[#06121f] text-slate-100 antialiased selection:bg-cyan-400/30">
        {children}
      </body>
    </html>
  );
}
