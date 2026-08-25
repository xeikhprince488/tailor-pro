import { motion } from 'framer-motion';
import { Users, ShoppingBag, CheckCircle, Clock } from 'lucide-react';
import type { DashboardSummary } from '@/types';

const iconProps = { size: 16, strokeWidth: 2 };

interface StatCardsProps {
  summary?: DashboardSummary;
}

export function StatCards({ summary }: StatCardsProps) {
  const cards = [
    {
      label: 'Total Customers',
      value: summary?.totalCustomers ?? 0,
      icon: <Users {...iconProps} className="text-[#0D3791] dark:text-blue-400" />,
      bg: 'bg-blue-50 dark:bg-blue-950/60',
    },
    {
      label: 'Pending Orders',
      value: summary?.pendingOrders ?? 0,
      icon: <Clock {...iconProps} className="text-[#583904] dark:text-amber-400" />,
      bg: 'bg-amber-50 dark:bg-amber-950/60',
    },
    {
      label: 'Completed',
      value: summary?.completedOrders ?? 0,
      icon: <CheckCircle {...iconProps} className="text-emerald-600 dark:text-emerald-400" />,
      bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    },
    {
      label: "Today's Orders",
      value: summary?.todaysOrders ?? 0,
      icon: <ShoppingBag {...iconProps} className="text-purple-600 dark:text-purple-400" />,
      bg: 'bg-purple-50 dark:bg-purple-950/60',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      {cards.map((card, i) => (
        <motion.div
          key={card.label}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06 }}
          className="card p-4 sm:p-5 flex items-center gap-3 sm:gap-4 card-hover bg-white dark:bg-slate-800 dark:border-slate-700"
        >
          <div className={`flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0 ${card.bg}`}>
            {card.icon}
          </div>
          <div>
            <p className="text-[11px] text-slate-400 dark:text-slate-400 font-medium leading-tight">{card.label}</p>
            <p className="text-xl font-bold text-[#0D3791] dark:text-blue-400 leading-tight mt-0.5">{card.value}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
