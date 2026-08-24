import { motion } from 'framer-motion';
import { Construction } from 'lucide-react';
import type { ReactNode } from 'react';

interface ComingSoonPageProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  features?: string[];
}

export function ComingSoonPage({ title, description, icon, features }: ComingSoonPageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col items-center justify-center min-h-screen p-8"
    >
      <div className="max-w-sm w-full text-center">
        {/* Icon */}
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-100 mx-auto mb-5">
          {icon ?? <Construction size={26} className="text-slate-400" />}
        </div>

        {/* Badge */}
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#0D3791] border border-blue-100 mb-4">
          Next Milestone
        </span>

        <h2 className="text-xl font-bold text-[#0D3791] tracking-tight mb-2">{title}</h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          {description ?? 'This module will be implemented in the next milestone.'}
        </p>

        {features && features.length > 0 && (
          <div className="mt-7 card p-5 text-left">
            <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Planned Features
            </p>
            <ul className="space-y-2">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-sm text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0D3791] flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Progress */}
        <div className="mt-7">
          <div className="flex items-center justify-between mb-1.5 text-[11px]">
            <span className="text-slate-400">Module progress</span>
            <span className="font-medium text-slate-500">Design phase</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full">
            <div className="w-[15%] h-full bg-[#0D3791] rounded-full" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
