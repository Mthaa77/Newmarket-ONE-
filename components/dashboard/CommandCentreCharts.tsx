'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface MonthlyChartDatum {
  label: string;
  turnoverMillions: number;
  turnoverCents: number;
  footfallThousands: number;
  footfallTotal: number;
  completionPct: number;
}

export interface OccupancyRingDatum {
  name: string;
  value: number;
  color: string;
}

export function TurnoverFootfallChart({
  data,
  canSeeTurnover,
}: {
  data: MonthlyChartDatum[];
  canSeeTurnover: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="nmGoldBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6C995" stopOpacity={0.96} />
            <stop offset="100%" stopColor="#B88D48" stopOpacity={0.86} />
          </linearGradient>
          <linearGradient id="nmSkyBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity={0.96} />
            <stop offset="100%" stopColor="#2563EB" stopOpacity={0.82} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,160,185,0.22)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 12, fill: '#7D92A8' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          yAxisId="left"
          tick={{ fontSize: 12, fill: '#B68A45' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `R${v}M`}
        />
        <YAxis
          yAxisId="right"
          orientation="right"
          tick={{ fontSize: 12, fill: '#4E8EF7' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}k`}
        />
        <Tooltip
          cursor={{ fill: 'rgba(210, 177, 124, 0.08)' }}
          contentStyle={{
            backgroundColor: 'rgba(15, 26, 43, 0.94)',
            borderColor: '#304359',
            borderRadius: '12px',
            color: '#F7F0E5',
            fontSize: '12px',
            boxShadow: '0 10px 28px -8px rgba(0,0,0,0.45)',
          }}
          formatter={(value, name) => {
            const label = String(name ?? '');
            if (label === 'Approved Turnover') return [`R ${value ?? 0}M`, label];
            return [`${value ?? 0}k visits`, label];
          }}
        />
        {canSeeTurnover && (
          <Bar
            yAxisId="left"
            dataKey="turnoverMillions"
            name="Approved Turnover"
            fill="url(#nmGoldBarGrad)"
            radius={[8, 8, 2, 2]}
            animationDuration={550}
          />
        )}
        <Bar
          yAxisId="right"
          dataKey="footfallThousands"
          name="Footfall (000s)"
          fill="url(#nmSkyBarGrad)"
          radius={[8, 8, 2, 2]}
          animationDuration={620}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function OccupancyDonutChart({ data }: { data: OccupancyRingDatum[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          innerRadius={52}
          outerRadius={72}
          startAngle={90}
          endAngle={-270}
          paddingAngle={3}
          stroke="none"
          animationDuration={550}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            backgroundColor: 'rgba(15, 26, 43, 0.94)',
            borderColor: '#304359',
            borderRadius: '10px',
            color: '#F7F0E5',
            fontSize: '12px',
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

