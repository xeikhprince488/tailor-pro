import { motion } from 'framer-motion';
import { Users, ShoppingBag, CheckCircle, Clock } from 'lucide-react';
import { mockCustomers } from '@/mocks/customers';
import { mockOrders } from '@/mocks/orders';

const iconProps = { size: 16, strokeWidth: 2 };

export function StatCards() {
  const totalCustomers  = mockCustomers.length;
  const pendingOrders   = mockOrders.filter((o) => o.status === 'Pending').length;
  const completedOrders = mockOrders.filter((o) => o.status === 'Ready' || o.status === 'Delivered').length;
  const todaysOrders    = 3; // fixed mock value

  const cards = [
    {
      label: 'Total Customers',
      value: totalCustomers,
      icon: <Users {...iconProps} className="text-[#0D3791]" />,
      bg: 'bg-blue-50',
    },
    {
      label: 'Pending Orders',
      value: pendingOrders,
      icon: <Clock {...iconProps} className="text-[#583904]" />,
      bg: 'bg-amber-50',
    },
    {
      label: 'Completed',
      value: completedOrders,
      icon: <CheckCircle {...iconProps} className="text-emerald-600" />,
      bg: 'bg-emerald-50',
    },
    {
      label: "Today's Orders",
      value: todaysOrders,
      icon: <ShoppingBag {...iconProps} className="text-purple-600" />,
      bg: 'bg-purple-50',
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
          className="card p-4 sm:p-5 flex items-center gap-3 sm:gap-4 card-hover"
        >
          <div className={`flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0 ${card.bg}`}>
            {card.icon}
          </div>
          <div>
            <p className="text-[11px] text-slate-400 font-medium leading-tight">{card.label}</p>
            <p className="text-xl font-bold text-[#0D3791] leading-tight mt-0.5">{card.value}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
