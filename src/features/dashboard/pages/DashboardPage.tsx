import { motion } from 'framer-motion';
import { StatCards } from '../components/StatCards';
import { WeeklyOrdersChart, MonthlyRevenueChart, CategoryPieChart } from '../components/Charts';

export function DashboardPage() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="p-4 sm:p-6 space-y-4 sm:space-y-5 max-w-[1400px]"
    >
      {/* Header */}
      <div>
        <h1 className="text-lg font-bold text-[#0D3791] tracking-tight">Dashboard</h1>
        <p className="text-xs text-slate-400 mt-0.5">Your tailor shop at a glance</p>
      </div>

      {/* Stat Cards — 2-col on mobile, 4-col on xl */}
      <StatCards />

      {/* Charts row 1: stacked on mobile, side-by-side on lg */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WeeklyOrdersChart />
        <MonthlyRevenueChart />
      </div>

      {/* Charts row 2: Pie full width on mobile, 1/3 + 2/3 on lg */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <CategoryPieChart />

        {/* Business Summary */}
        <div className="lg:col-span-2 card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <p className="text-sm font-semibold text-[#0D3791] mb-0.5">Business Summary</p>
            <p className="text-xs text-slate-400 mb-4">Current snapshot of operations</p>
          </div>

          {/* 2-col grid on all sizes (tiles are small enough) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Total Orders',     value: '20',       sub: 'All time' },
              { label: 'Completion Rate',  value: '60%',      sub: 'Completed + Delivered' },
              { label: 'Avg. Order Value', value: 'PKR 14K',  sub: 'Estimated avg.' },
              { label: 'Top Category',     value: 'Suit',     sub: '38% of orders' },
              { label: 'Total Revenue',    value: 'PKR 1.5M', sub: 'This year (est.)' },
              { label: 'New This Month',   value: '5',        sub: 'Customers added' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-0.5 p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider leading-tight">
                  {item.label}
                </p>
                <p className="text-base font-bold text-[#0D3791] leading-tight">{item.value}</p>
                <p className="text-[10px] text-slate-400 leading-tight">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
