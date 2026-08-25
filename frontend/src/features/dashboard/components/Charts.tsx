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
  Legend,
  type PieLabelRenderProps,
} from 'recharts';
import type { WeeklyOrderData, MonthlyRevenueData, CategoryOrderData } from '@/types';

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
  const val = payload[0].value;
  const display = typeof val === 'number' && val >= 1000
    ? `${(val / 1000).toFixed(0)}K`
    : val;
  return (
    <div className="card px-3 py-2 shadow-xl text-xs border-slate-200 bg-white dark:bg-slate-800 dark:border-slate-700">
      {label && <p className="font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">{label}</p>}
      <p className="font-medium text-[#2563EB] dark:text-blue-300">{prefix}{display}{suffix}</p>
    </div>
  );
}

/* ── Weekly Orders Bar ── */
interface WeeklyOrdersChartProps {
  data?: WeeklyOrderData[];
}

export function WeeklyOrdersChart({ data = [] }: WeeklyOrdersChartProps) {
  return (
    <div className="card p-4 sm:p-5 h-full bg-white dark:bg-slate-800 dark:border-slate-700">
      <p className="text-sm font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">Weekly Orders</p>
      <p className="text-xs text-slate-400 dark:text-slate-400 mb-4">Orders placed this week</p>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} barCategoryGap="38%">
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
          <Tooltip content={<ChartTooltip suffix=" orders" />} cursor={{ fill: '#f8fafc', radius: 4 }} />
          <Bar dataKey="orders" radius={[6, 6, 0, 0]} maxBarSize={32}>
            {data.map((_entry, index) => (
              <Cell key={index} fill="#2563EB" fillOpacity={index === 3 ? 1 : 0.55} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ── Monthly Revenue Area ── */
interface MonthlyRevenueChartProps {
  data?: MonthlyRevenueData[];
}

export function MonthlyRevenueChart({ data = [] }: MonthlyRevenueChartProps) {
  return (
    <div className="card p-5 h-full bg-white dark:bg-slate-800 dark:border-slate-700">
      <p className="text-sm font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">Monthly Revenue</p>
      <p className="text-xs text-slate-400 dark:text-slate-400 mb-4">Revenue trend this year (PKR)</p>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#0D3791" stopOpacity={0.18} />
              <stop offset="95%" stopColor="#0D3791" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v: number) => `${v / 1000}K`} />
          <Tooltip content={<ChartTooltip prefix="PKR " />} />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#0D3791"
            strokeWidth={2.5}
            fill="url(#revGrad)"
            dot={false}
            activeDot={{ r: 4, fill: '#0D3791', strokeWidth: 0 }}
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
  const ir = typeof innerRadius === 'number' ? innerRadius : parseFloat(String(innerRadius));
  const or = typeof outerRadius === 'number' ? outerRadius : parseFloat(String(outerRadius));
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

interface CategoryPieChartProps {
  data?: CategoryOrderData[];
}

export function CategoryPieChart({ data = [] }: CategoryPieChartProps) {
  // Only include categories with orders > 0 for a clean chart representation
  const activeData = data.filter((item) => item.orders > 0);
  const chartData = activeData.length > 0 ? activeData : data;

  const formattedData = chartData.map((item) => ({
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
        <p className="text-xs text-slate-400 dark:text-slate-400 mb-2">Distribution of garment types</p>
      </div>

      {totalOrders === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center min-h-[200px] text-center p-4">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500">No category orders yet</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Hover over slices when orders are placed</p>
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
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                fontSize: '12px',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                padding: '8px 12px',
              }}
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
