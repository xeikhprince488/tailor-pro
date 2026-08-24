import React from 'react';
import { motion } from 'framer-motion';
import { Users, ShoppingBag, Tag, Briefcase, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QUICK_ACTIONS = [
  {
    label: 'New Customer',
    description: 'Add a customer',
    icon: <Users size={20} />,
    iconBg: 'bg-blue-50',
    iconColor: 'text-[#2563EB]',
    path: '/customers',
  },
  {
    label: 'New Order',
    description: 'Create an order',
    icon: <ShoppingBag size={20} />,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
    path: '/orders',
  },
  {
    label: 'Categories',
    description: 'Manage categories',
    icon: <Tag size={20} />,
    iconBg: 'bg-purple-50',
    iconColor: 'text-purple-600',
    path: '/categories',
  },
  {
    label: 'Workers & Queue',
    description: 'Manage tailors & queue',
    icon: <Briefcase size={20} />,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
    path: '/workers',
  },
];

export function QuickActions() {
  const navigate = useNavigate();

  return (
    <div className="card p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-800">Quick Actions</h3>
        <p className="text-xs text-slate-400 mt-0.5">Common tasks at a glance</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {QUICK_ACTIONS.map((action, index) => (
          <motion.button
            key={action.label}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.06 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(action.path)}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all text-left group"
          >
            <div
              className={`flex items-center justify-center w-9 h-9 rounded-lg flex-shrink-0 ${action.iconBg}`}
            >
              <span className={action.iconColor}>{action.icon}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">
                {action.label}
              </p>
              <p className="text-xs text-slate-400 truncate">{action.description}</p>
            </div>
            <ArrowRight
              size={14}
              className="text-slate-300 group-hover:text-slate-500 transition-colors flex-shrink-0 mt-0.5"
            />
          </motion.button>
        ))}
      </div>
    </div>
  );
}
