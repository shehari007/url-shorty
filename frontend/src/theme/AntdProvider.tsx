'use client';

import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App as AntApp, ConfigProvider } from 'antd';
import type { ReactNode } from 'react';
import { useThemeMode } from './ThemeProvider';
import { darkTheme, lightTheme } from './tokens';

/**
 * Ant Design, for the admin console only.
 *
 * Mounted by `app/admin/layout.tsx` rather than the root layout, so the antd
 * runtime and its CSS-in-JS registry never load on the public site.
 */
export function AntdProvider({ children }: { children: ReactNode }) {
  const { mode } = useThemeMode();

  return (
    <AntdRegistry>
      <ConfigProvider theme={mode === 'dark' ? darkTheme : lightTheme}>
        <AntApp>{children}</AntApp>
      </ConfigProvider>
    </AntdRegistry>
  );
}
