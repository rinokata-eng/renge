import type { Metadata, Viewport } from 'next';
import { BottomNav } from '@/components/BottomNav';
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const siteTitle = 'Renge | 必要なものだけをすくい上げるデータベース';
const siteDescription =
  '「担々麺には穴あきレンゲが必要」のように、まだデータベース化されていない情報をミッケみんなで集めるサービス。タシカニを押して、次に調べるテーマを決めよう。';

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
  twitter: { card: 'summary', title: siteTitle, description: siteDescription },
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
      </body>
    </html>
  );
}
