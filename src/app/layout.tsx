import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { BottomNav } from '@/components/BottomNav';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const siteTitle = 'Renge｜みんなで作るここだけのデータベース';
const siteDescription =
  '＼みんなで作るここだけのデータベース🦀／ □「これにはアレが必要なのに出てこない」を解決 □ ミツケテで依頼、ミッケが報告 □ たしかに、で同意を集める';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteTitle, template: '%s | Renge' },
  description: siteDescription,
  applicationName: 'Renge',
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    url: siteUrl,
    siteName: 'Renge',
    title: siteTitle,
    description: siteDescription,
  },
  twitter: { card: 'summary_large_image', title: siteTitle, description: siteDescription },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fffbfc',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
        <BottomNav />
        <Analytics />
      </body>
    </html>
  );
}
