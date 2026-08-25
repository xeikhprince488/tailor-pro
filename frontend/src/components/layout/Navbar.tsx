import { useState } from 'react';
import { Search, Bell, ChevronDown } from 'lucide-react';
import { getCurrentDate, getInitials } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';

interface NavbarProps {
  title?: string;
}

export function Navbar({ title }: NavbarProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  useDebounce(searchQuery, 300);

  const displayName = user?.name || user?.username || 'User';

  return (
    <header className="h-14 flex items-center justify-between px-6 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700/80 flex-shrink-0 sticky top-0 z-30 transition-colors duration-200">
      {/* Left */}
      <div className="flex items-center gap-4">
        {title && (
          <h1 className="text-base font-semibold text-[#0D3791] dark:text-blue-400">{title}</h1>
        )}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl w-56 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#2563EB] transition-all placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400 dark:text-slate-500 hidden lg:block">{getCurrentDate()}</span>

        <button
          type="button"
          className="relative flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition-colors"
          title="Notifications"
        >
          <Bell size={17} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-[#2563EB] rounded-full" />
        </button>

        <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-[#0D3791] dark:bg-blue-600 text-white text-xs font-bold">
            {getInitials(displayName)}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold text-[#0D3791] dark:text-blue-400 leading-tight">
              {displayName}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight uppercase font-medium">
              {user?.role ?? 'Staff'}
            </p>
          </div>
          <ChevronDown size={14} className="text-slate-400" />
        </div>
      </div>
    </header>
  );
}
