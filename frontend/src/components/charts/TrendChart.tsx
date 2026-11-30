'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useThemeMode } from '@/theme/ThemeProvider';

interface Point {
  date: string;
  value: number;
}

/**
 * Single-series area chart used for click and link trends.
 * Colours are read from the active theme rather than hard-coded so the chart
 * stays legible in both light and dark mode.
 */
export function TrendChart({ data, label, height = 260 }: { data: Point[]; label: string; height?: number }) {
  const { mode } = useThemeMode();

  // Mirrors the CSS tokens in globals.css; recharts needs literal colours.
  const dark = mode === 'dark';
  const stroke = dark ? '#e8673d' : '#c03c17';
  const grid = dark ? '#302e28' : '#e2ded4';
  const axis = dark ? '#8f8a7e' : '#6b675d';
  const surface = dark ? '#1a1915' : '#fcfbf8';
  const border = dark ? '#302e28' : '#d8d4c9';
  const text = dark ? '#f2efe7' : '#16150f';

  const formatted = data.map((point) => ({
    ...point,
    label: new Date(point.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid stroke={grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: axis, fontSize: 11.5, fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={{ stroke: grid }}
            minTickGap={24}
          />
          <YAxis tick={{ fill: axis, fontSize: 11.5, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} allowDecimals={false} width={44} />
          <Tooltip
            cursor={{ stroke: stroke, strokeWidth: 1, strokeDasharray: '4 4' }}
            contentStyle={{
              background: surface,
              border: `1px solid ${border}`,
              borderRadius: 6,
              color: text,
              fontSize: 13,
              boxShadow: 'none',
            }}
            labelStyle={{ color: axis, marginBottom: 4 }}
            formatter={(value) => [Number(value ?? 0).toLocaleString('en-US'), label]}
          />
          <Area
            type="linear"
            dataKey="value"
            stroke={stroke}
            strokeWidth={2}
            fill={stroke}
            fillOpacity={0.08}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: surface }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
