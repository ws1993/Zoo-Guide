import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { STATS } from '@/lib/zoo/model';
import './globals.css';

const SITE_TITLE = 'Lucky动物园 · 森屿手账';
const SITE_DESC = `面向儿童科普的虚拟自然生态动物园：${STATS.zones} 个生态区、${STATS.animals} 位动物朋友的互动地图与博物图鉴，支持中英文名称朗读与动物叫声试听。`;

export const metadata: Metadata = {
  title: {
    default: SITE_TITLE,
    template: '%s · Lucky动物园',
  },
  description: SITE_DESC,
  applicationName: SITE_TITLE,
  keywords: ['动物园', '儿童科普', '互动地图', '博物图鉴', '动物叫声', '语音朗读'],
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESC,
    type: 'website',
    locale: 'zh_CN',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#F5F0E4',
  width: 'device-width',
  initialScale: 1,
  // 触摸屏上禁止缩放（双指捏合）：maximum-scale 锁住缩放上限，
  // user-scalable=no 显式声明，供 Android/Chrome 等遵守该指令的移动端浏览器生效。
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}