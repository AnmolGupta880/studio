'use client';

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { orders } from '@/lib/data';

const chartData = [
  {
    status: 'Pending',
    count: orders.filter((o) => o.status === 'Pending').length,
  },
  {
    status: 'Packed',
    count: orders.filter((o) => o.status === 'Packed').length,
  },
  {
    status: 'Shipped',
    count: orders.filter((o) => o.status === 'Shipped').length,
  },
  {
    status: 'Delivered',
    count: orders.filter((o) => o.status === 'Delivered').length,
  },
  {
    status: 'Cancelled',
    count: orders.filter((o) => o.status === 'Cancelled').length,
  },
];

const chartConfig = {
  count: {
    label: 'Orders',
    color: 'hsl(var(--primary))',
  },
} satisfies ChartConfig;

export function OrdersByStatusChart() {
  return (
    <ChartContainer config={chartConfig} className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart accessibilityLayer data={chartData}>
          <XAxis
            dataKey="status"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={(value) => value.slice(0, 3)}
          />
          <YAxis />
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          <Bar dataKey="count" fill="var(--color-count)" radius={8} />
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}
