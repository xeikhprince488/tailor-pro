import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  PieChart,
  Pie,
  Cell,
  type PieLabelRenderProps,
} from 'recharts';
import type { WeeklyOrderData, MonthlyRevenueData, CategoryOrderData } from '@/types';

/* ── Detect dark mode ── */
function isDark() {
  return document.documentElement.classList.contains('dark');
}

/* ── Shared custom tooltip ── */
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number | string; color?: string }>;
  label?: string;
  suffix?: string;
  prefix?: string;
}

function ChartTooltip({ active, payload, label, suffix = '', prefix = '' }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const dark = isDark();
  const val = payload[0].value;
  const display = typeof val === 'number' && val >= 1000
    ? `${(val / 1000).toFixed(0)}K`
    : val;
  return (
    <div style={{
      background: dark ? '#1e3a5f' : '#ffffff',
      border: `1px solid ${dark ? '#3b82f6' : '#e2e8f0'}`,
      borderRadius: 10,
      padding: '7px 12px',
      boxShadow: dark ? '0 8px 24px rgba(0,0,0,0.5)' : '0 10px 25px rgba(0,0,0,0.1)',
      fontSize: 12,
      minWidth: 80,
    }}>
      {label && <p style={{ fontWeight: 600, color: dark ? '#93c5fd' : '#0D3791', marginBottom: 2 }}>{label}</p>}
      <p style={{ fontWeight: 500, color: dark ? '#bfdbfe' : '#2563EB' }}>{prefix}{display}{suffix}</p>
    </div>
  );
}

/* ── Weekly Orders Bar Chart ── */
interface WeeklyOrdersChartProps { data?: WeeklyOrderData[]; }

export function WeeklyOrdersChart({ data = [] }: WeeklyOrdersChartProps) {
  const dark = isDark();

  return (
    <div className="card p-4 sm:p-5 h-full bg-white dark:bg-slate-800 dark:border-slate-700">
      <p className="text-sm font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">Weekly Orders</p>
      <p className="text-xs text-slate-400 mb-4">Orders placed this week</p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} barCategoryGap="38%">
          {/* WHITE grid lines in dark mode */}
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={dark ? 'rgba(255,255,255,0.20)' : '#f1f5f9'}
            vertical={false}
          />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: dark ? '#ffffff' : '#94a3b8' }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: dark ? '#ffffff' : '#94a3b8' }}
            allowDecimals={false}
          />
          <Tooltip
            content={<ChartTooltip suffix=" orders" />}
            cursor={{ fill: dark ? 'rgba(59,130,246,0.18)' : '#f8fafc', radius: 4 }}
          />
          {/* WHITE bars in dark mode */}
          <Bar dataKey="orders" radius={[6, 6, 0, 0]} maxBarSize={32}>
            {data.map((_entry, index) => (
              <Cell
                key={index}
                fill={dark ? '#ffffff' : '#2563EB'}
                fillOpacity={dark ? (index === 3 ? 1 : 0.65) : (index === 3 ? 1 : 0.55)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Monthly Revenue Area Chart ── */
interface MonthlyRevenueChartProps { data?: MonthlyRevenueData[]; }

export function MonthlyRevenueChart({ data = [] }: MonthlyRevenueChartProps) {
  const dark = isDark();
  const lineColor = dark ? '#ffffff' : '#0D3791';

  return (
    <div className="card p-5 h-full bg-white dark:bg-slate-800 dark:border-slate-700">
      <p className="text-sm font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">Monthly Revenue</p>
      <p className="text-xs text-slate-400 mb-4">Revenue trend this year (PKR)</p>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              {/* WHITE gradient fill in dark mode */}
              <stop offset="5%"  stopColor={dark ? '#ffffff' : '#0D3791'} stopOpacity={dark ? 0.20 : 0.18} />
              <stop offset="95%" stopColor={dark ? '#ffffff' : '#0D3791'} stopOpacity={0} />
            </linearGradient>
          </defs>
          {/* WHITE grid lines in dark mode */}
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={dark ? 'rgba(255,255,255,0.20)' : '#f1f5f9'}
            vertical={false}
          />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: dark ? '#ffffff' : '#94a3b8' }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: dark ? '#ffffff' : '#94a3b8' }}
            tickFormatter={(v: number) => `${v / 1000}K`}
          />
          <Tooltip content={<ChartTooltip prefix="PKR " />} />
          {/* WHITE line stroke in dark mode */}
          <Area
            type="monotone"
            dataKey="revenue"
            stroke={lineColor}
            strokeWidth={2.5}
            fill="url(#revGrad)"
            dot={false}
            activeDot={{ r: 4, fill: lineColor, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Category Pie / Donut ── */
const renderPieLabel = (props: PieLabelRenderProps) => {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;
  if (
    cx === undefined || cy === undefined || midAngle === undefined ||
    innerRadius === undefined || outerRadius === undefined || percent === undefined
  ) return null;

  const RADIAN = Math.PI / 180;
  const ir  = typeof innerRadius === 'number' ? innerRadius : parseFloat(String(innerRadius));
  const or  = typeof outerRadius === 'number' ? outerRadius : parseFloat(String(outerRadius));
  const cxN = typeof cx === 'number' ? cx : parseFloat(String(cx));
  const cyN = typeof cy === 'number' ? cy : parseFloat(String(cy));
  const ma  = typeof midAngle === 'number' ? midAngle : parseFloat(String(midAngle));
  const pct = typeof percent === 'number' ? percent : parseFloat(String(percent));

  if (pct < 0.04) return null;
  const radius = ir + (or - ir) * 0.55;
  const x = cxN + radius * Math.cos(-ma * RADIAN);
  const y = cyN + radius * Math.sin(-ma * RADIAN);

  return (
    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600}>
      {`${(pct * 100).toFixed(0)}%`}
    </text>
  );
};

interface CategoryPieChartProps { data?: CategoryOrderData[]; }

export function CategoryPieChart({ data = [] }: CategoryPieChartProps) {
  const dark = isDark();
  const activeData = data.filter(item => item.orders > 0);
  const chartData = activeData.length > 0 ? activeData : data;

  const formattedData = chartData.map(item => ({
    name: item.name,
    value: item.orders,
    color: item.color,
    percentage: item.percentage,
  }));

  const totalOrders = data.reduce((acc, curr) => acc + curr.orders, 0);

  return (
    <div className="card p-5 h-full bg-white dark:bg-slate-800 dark:border-slate-700 flex flex-col justify-between">
      <div>
        <p className="text-sm font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">Orders by Category</p>
        <p className="text-xs text-slate-400 mb-2">Distribution of garment types</p>
      </div>

      {totalOrders === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center min-h-[200px] text-center p-4">
          <p className="text-xs font-semibold text-slate-400">No category orders yet</p>
          <p className="text-[11px] text-slate-400 mt-1">Hover over slices when orders are placed</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={230}>
          <PieChart>
            <Pie
              data={formattedData}
              cx="50%"
              cy="50%"
              outerRadius={82}
              innerRadius={46}
              dataKey="value"
              labelLine={false}
              label={renderPieLabel}
              paddingAngle={3}
            >
              {formattedData.map((entry, index) => (
                <Cell key={index} fill={entry.color} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                background: dark ? '#1e3a5f' : '#ffffff',
                border: `1px solid ${dark ? '#3b82f6' : '#e2e8f0'}`,
                borderRadius: 10,
                fontSize: 12,
                boxShadow: dark ? '0 8px 24px rgba(0,0,0,0.5)' : '0 10px 25px rgba(0,0,0,0.1)',
                padding: '8px 12px',
                color: dark ? '#ffffff' : '#0f172a',
              }}
              itemStyle={{ color: dark ? '#bfdbfe' : '#2563EB' }}
              labelStyle={{ color: dark ? '#93c5fd' : '#0D3791', fontWeight: 600 }}
              formatter={(value: unknown, name: unknown, item: unknown) => {
                const payload = (item as { payload?: { percentage?: number } })?.payload;
                const pct = payload?.percentage !== undefined ? `${payload.percentage}%` : '';
                return [`${value} orders ${pct ? `(${pct})` : ''}`, String(name)];
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
