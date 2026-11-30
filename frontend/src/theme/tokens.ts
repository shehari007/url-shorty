import { theme, type ThemeConfig } from 'antd';

/**
 * Ant Design tokens for the admin console.
 *
 * They mirror the CSS variables in `app/globals.css` (paper, ink, one vermilion
 * signal colour) so the console and the public site read as one product.
 * Categorical chart colours are muted rather than neon so they sit on paper.
 */

export const brand = {
  primary: '#c03c17',
  primaryDark: '#e0603a',
  success: '#1d7a4b',
  successDark: '#4fc48b',
  warning: '#9a6200',
  warningDark: '#e3a23a',
  error: '#b3261e',
  errorDark: '#f07465',
} as const;

/** Per-tile accents. Ordered so adjacent cards never share a hue. */
export const accents = ['blue', 'cyan', 'emerald', 'amber', 'rose', 'violet'] as const;
export type Accent = (typeof accents)[number];

/** Chart series colours, distinguishable in both themes. */
export const chartColors = ['#c03c17', '#2f5d8a', '#2b7471', '#9a6200', '#6b4f9a', '#b23a48', '#3b7a3a', '#6b675d'];

const shared: ThemeConfig['token'] = {
  fontFamily:
    "var(--font-sans), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  fontFamilyCode: "var(--font-mono), ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  borderRadius: 6,
  borderRadiusLG: 8,
  borderRadiusSM: 4,
  wireframe: false,
  fontSize: 15,
  sizeStep: 4,
  controlHeight: 40,
  motionDurationMid: '0.18s',
  motionEaseInOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
};

export const lightTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    ...shared,
    colorPrimary: brand.primary,
    colorInfo: brand.primary,
    colorSuccess: brand.success,
    colorWarning: brand.warning,
    colorError: brand.error,
    colorLink: brand.primary,
    colorBgLayout: '#f5f3ee',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBorder: '#d8d4c9',
    colorBorderSecondary: '#e6e2d9',
    colorText: '#16150f',
    colorTextSecondary: '#47443c',
    colorTextTertiary: '#6b675d',
    colorTextQuaternary: '#9a958a',
    boxShadowTertiary: '0 1px 2px rgba(22,21,15,.05)',
  },
  components: {
    Layout: { headerBg: 'transparent', bodyBg: '#f5f3ee', footerBg: 'transparent', headerHeight: 68, siderBg: '#fcfbf8' },
    Card: { borderRadiusLG: 8, paddingLG: 24 },
    Button: { fontWeight: 600, primaryShadow: 'none' },
    Input: { paddingBlock: 9 },
    Menu: {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      horizontalItemSelectedColor: brand.primary,
      activeBarBorderWidth: 0,
      itemSelectedBg: 'rgba(192,60,23,.09)',
      itemHoverBg: 'rgba(22,21,15,.04)',
      itemBorderRadius: 4,
      itemMarginInline: 8,
    },
    Table: { headerBg: '#f0ede6', headerSplitColor: 'transparent', rowHoverBg: '#f5f3ee', borderColor: '#e6e2d9' },
    Statistic: { contentFontSize: 30 },
    Tag: { defaultBg: '#ebe8e0', borderRadiusSM: 3 },
    Segmented: { itemSelectedBg: '#fcfbf8' },
    Tooltip: { colorBgSpotlight: '#16150f' },
  },
};

export const darkTheme: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    ...shared,
    colorPrimary: brand.primaryDark,
    colorInfo: brand.primaryDark,
    colorSuccess: brand.successDark,
    colorWarning: brand.warningDark,
    colorError: brand.errorDark,
    colorLink: brand.primaryDark,
    colorBgLayout: '#12110e',
    colorBgContainer: '#1a1915',
    colorBgElevated: '#22201b',
    colorBorder: '#302e28',
    colorBorderSecondary: '#24221e',
    colorText: '#f2efe7',
    colorTextSecondary: '#c0bbae',
    colorTextTertiary: '#8f8a7e',
    colorTextQuaternary: '#6e695f',
    boxShadowTertiary: '0 1px 2px rgba(0,0,0,.4)',
  },
  components: {
    Layout: { headerBg: 'transparent', bodyBg: '#12110e', footerBg: 'transparent', headerHeight: 68, siderBg: '#1a1915' },
    Card: { borderRadiusLG: 8, paddingLG: 24, colorBgContainer: '#1a1915' },
    Button: { fontWeight: 600, primaryShadow: 'none' },
    Input: { paddingBlock: 9, colorBgContainer: '#22201b' },
    Menu: {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      horizontalItemSelectedColor: brand.primaryDark,
      activeBarBorderWidth: 0,
      itemSelectedBg: 'rgba(224,96,58,.16)',
      itemHoverBg: 'rgba(242,239,231,.06)',
      itemBorderRadius: 4,
      itemMarginInline: 8,
    },
    Table: { headerBg: '#22201b', headerSplitColor: 'transparent', rowHoverBg: '#22201b', borderColor: '#24221e' },
    Statistic: { contentFontSize: 30 },
    Tag: { defaultBg: '#24221e', borderRadiusSM: 3 },
    Segmented: { itemSelectedBg: '#22201b' },
  },
};
