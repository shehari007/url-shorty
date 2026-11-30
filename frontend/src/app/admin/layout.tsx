import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AntdProvider } from '@/theme/AntdProvider';
import './admin.css';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · Shorty Admin' },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/**
 * `/admin/login` renders standalone, while everything under `(console)` gets the
 * authenticated shell from its own layout. Ant Design and the console styles
 * are mounted here, so neither ships to public pages.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AntdProvider>{children}</AntdProvider>;
}
