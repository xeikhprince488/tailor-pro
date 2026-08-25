import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { StatCards } from '../components/StatCards';
import { WeeklyOrdersChart, MonthlyRevenueChart, CategoryPieChart } from '../components/Charts';
import { dashboardService } from '@/services/dashboardService';
import { useSettingsContext } from '@/features/settings/context/SettingsContext';
import type { DashboardResponseData } from '@/types';

export function DashboardPage() {
  const [dashboardData, setDashboardData] = useState<DashboardResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const { settings } = useSettingsContext();

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await dashboardService.getDashboardData();
      setDashboardData(data);
    } catch (err: unknown) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const currencySymbol = settings.currency || 'PKR';
  const bs = dashboardData?.businessSummary;

  const formatAvgValue = (val?: number) => {
    if (val === undefined || val === null) return '0';
    if (val >= 1000) return `${currencySymbol} ${(val / 1000).toFixed(0)}K`;
    return `${currencySymbol} ${val}`;
  };

  const formatTotalRevenue = (val?: number) => {
    if (val === undefined || val === null) return `${currencySymbol} 0`;
    if (val >= 1000000) return `${currencySymbol} ${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${currencySymbol} ${(val / 1000).toFixed(0)}K`;
    return `${currencySymbol} ${val}`;
  };

  const businessSummaryItems = [
    { label: 'Total Orders',     value: bs?.totalOrders?.toString() ?? '0',                     sub: 'All time' },
    { label: 'Completion Rate',  value: `${bs?.completionRate ?? 0}%`,                          sub: 'Completed + Delivered' },
    { label: 'Avg. Order Value', value: formatAvgValue(bs?.avgOrderValue),                       sub: 'Estimated avg.' },
    { label: 'Top Category',     value: bs?.topCategory ?? 'N/A',                               sub: 'Most ordered' },
    { label: 'Total Revenue',    value: formatTotalRevenue(bs?.totalRevenue),                   sub: 'This year (est.)' },
    { label: 'New This Month',   value: bs?.newThisMonth?.toString() ?? '0',                    sub: 'Customers added' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="p-4 sm:p-6 space-y-4 sm:space-y-5 max-w-[1400px]"
    >
      {/* Header */}
      <div>
        <h1 className="text-lg font-bold text-[#0D3791] dark:text-blue-400 tracking-tight">Dashboard</h1>
        <p className="text-xs text-slate-400 dark:text-slate-400 mt-0.5">Your tailor shop at a glance</p>
      </div>

      {/* Stat Cards — 2-col on mobile, 4-col on xl */}
      <StatCards summary={dashboardData?.summary} />

      {/* Charts row 1: stacked on mobile, side-by-side on lg */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <WeeklyOrdersChart data={dashboardData?.weeklyOrders} />
        <MonthlyRevenueChart data={dashboardData?.monthlyRevenue} />
      </div>

      {/* Charts row 2: Pie full width on mobile, 1/3 + 2/3 on lg */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <CategoryPieChart data={dashboardData?.ordersByCategory} />

        {/* Business Summary */}
        <div className="lg:col-span-2 card p-5 sm:p-6 flex flex-col justify-between bg-white dark:bg-slate-800 dark:border-slate-700">
          <div>
            <p className="text-sm font-semibold text-[#0D3791] dark:text-blue-400 mb-0.5">Business Summary</p>
            <p className="text-xs text-slate-400 dark:text-slate-400 mb-4">Current snapshot of operations</p>
          </div>

          {/* 2-col grid on all sizes */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {businessSummaryItems.map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-0.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-700/80"
              >
                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider leading-tight">
                  {item.label}
                </p>
                <p className="text-base font-bold text-[#0D3791] dark:text-blue-400 leading-tight">{item.value}</p>
                <p className="text-[10px] text-slate-400 leading-tight">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
