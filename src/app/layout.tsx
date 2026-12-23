import type { Metadata, Viewport } from 'next';
import { BottomNav } from '@/components/BottomNav';
import './globals.css';

export const metadata: Metadata = {
  title: 'Renge | 必要なものだけをすくい上げるデータベース',
  description:
    '「担々麺には穴あきレンゲが必要」のように、まだデータベース化されていない情報をミッケみんなで集めるサービス。',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fffbfc',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased">
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
