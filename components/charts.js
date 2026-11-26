'use client';

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { num, shortDay } from '@/lib/format';

export const PALETTE = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-6)', '#94a3b8', '#f472b6'];

function Tip({ active, payload, label, labels, dateLabel = true }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      <div className="t">{dateLabel && /^\d{4}-\d{2}-\d{2}$/.test(label) ? shortDay(label) : label}</div>
      {payload.map((p) => (
        <div key={p.dataKey ?? p.name} className="row" style={{ gap: 6 }}>
          <i style={{ width: 9, height: 9, borderRadius: 3, background: p.color ?? p.payload?.fill, display: 'inline-block' }} />
          <span className="muted">{labels?.[p.dataKey] ?? p.name}</span>
          <strong style={{ marginLeft: 'auto', paddingLeft: 12 }}>{num(p.value)}</strong>
        </div>
      ))}
    </div>
  );
}

export function Legend({ series }) {
  return (
    <div className="legend">
      {series.map((s, i) => (
        <span key={s.key}>
          <i style={{ background: s.color ?? PALETTE[i] }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

const axis = { stroke: 'var(--text-3)', fontSize: 11.5, tickLine: false, axisLine: false };

// series: [{ key, label, color }]
export function TrendChart({ data, series, height = 280, stacked = false, type = 'area' }) {
  const labels = Object.fromEntries(series.map((s) => [s.key, s.label]));
  const Chart = type === 'line' ? LineChart : AreaChart;
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <Chart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color ?? PALETTE[i]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color ?? PALETTE[i]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="date" tickFormatter={shortDay} {...axis} minTickGap={24} />
          <YAxis allowDecimals={false} {...axis} width={48} />
          <Tooltip content={<Tip labels={labels} />} cursor={{ stroke: 'var(--border-strong)' }} />
          {series.map((s, i) =>
            type === 'line' ? (
              <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color ?? PALETTE[i]} strokeWidth={2.2} dot={false} activeDot={{ r: 4 }} />
            ) : (
              <Area
                key={s.key}
                type="monotone"
                dataKey={s.key}
                stackId={stacked ? '1' : undefined}
                stroke={s.color ?? PALETTE[i]}
                strokeWidth={2.2}
                fill={`url(#g-${s.key})`}
                activeDot={{ r: 4 }}
              />
            ),
          )}
        </Chart>
      </ResponsiveContainer>
    </div>
  );
}

export function DailyBars({ data, series, height = 240, stacked = true }) {
  const labels = Object.fromEntries(series.map((s) => [s.key, s.label]));
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="date" tickFormatter={shortDay} {...axis} minTickGap={24} />
          <YAxis allowDecimals={false} {...axis} width={48} />
          <Tooltip content={<Tip labels={labels} />} cursor={{ fill: 'var(--surface-2)' }} />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} stackId={stacked ? '1' : undefined} fill={s.color ?? PALETTE[i]} radius={stacked && i < series.length - 1 ? 0 : [4, 4, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// items: [{ label, n }]
export function HBars({ items, height, color = 'var(--chart-1)' }) {
  const h = height ?? Math.max(160, items.length * 34);
  return (
    <div style={{ width: '100%', height: h }}>
      <ResponsiveContainer>
        <BarChart data={items} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="label" width={140} {...axis} />
          <Tooltip content={<Tip dateLabel={false} labels={{ n: 'Count' }} />} cursor={{ fill: 'var(--surface-2)' }} />
          <Bar dataKey="n" radius={[0, 6, 6, 0]} maxBarSize={20}>
            {items.map((it, i) => (
              <Cell key={it.label} fill={it.color ?? (Array.isArray(color) ? color[i % color.length] : color)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// items: [{ label, n }]
export function Donut({ items, height = 200, center }) {
  const total = items.reduce((s, i) => s + i.n, 0);
  return (
    <div className="row wrap" style={{ gap: 18, alignItems: 'center' }}>
      <div style={{ width: height, height, position: 'relative', flexShrink: 0 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={total ? items : [{ label: 'None', n: 1 }]} dataKey="n" nameKey="label" innerRadius="62%" outerRadius="100%" paddingAngle={total ? 2 : 0} stroke="none">
              {(total ? items : [{ label: 'None' }]).map((it, i) => (
                <Cell key={it.label} fill={total ? (it.color ?? PALETTE[i % PALETTE.length]) : 'var(--surface-2)'} />
              ))}
            </Pie>
            {total > 0 && <Tooltip content={<Tip dateLabel={false} />} />}
          </PieChart>
        </ResponsiveContainer>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none', textAlign: 'center' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: 22 }}>{center ?? num(total)}</div>
            <div className="faint small">total</div>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 220 }}>
        {items.map((it, i) => (
          <div key={it.label} className="row" style={{ padding: '4px 0', fontSize: 13 }}>
            <i style={{ width: 10, height: 10, borderRadius: 3, background: it.color ?? PALETTE[i % PALETTE.length], display: 'inline-block' }} />
            <span className="ellipsis">{it.label}</span>
            <strong style={{ marginLeft: 'auto' }}>{num(it.n)}</strong>
            <span className="faint" style={{ width: 44, textAlign: 'right' }}>
              {total ? Math.round((it.n / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({ data, dataKey, color = 'var(--chart-1)' }) {
  return (
    <ResponsiveContainer>
      <AreaChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`sp-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.3} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={1.8} fill={`url(#sp-${dataKey})`} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
