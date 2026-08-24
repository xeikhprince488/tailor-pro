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
  useDebounce(searchQuery, 300); // ready for future backend search

  return (
    <header className="h-14 flex items-center justify-between px-6 bg-white border-b border-slate-100 flex-shrink-0 sticky top-0 z-30">
      {/* Left */}
      <div className="flex items-center gap-4">
        {title && (
          <h1 className="text-base font-semibold text-[#0D3791]">{title}</h1>
        )}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg w-56 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent focus:bg-white transition-all placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-slate-400 hidden lg:block">{getCurrentDate()}</span>

        <button
          className="relative flex items-center justify-center w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
          title="Notifications"
        >
          <Bell size={17} />
          <span className="absolute top-1 right-1 w-2 h-2 bg-[#2563EB] rounded-full" />
        </button>

        <button className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 hover:bg-slate-100 transition-colors">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-[#0D3791] text-white text-xs font-semibold">
            {user ? getInitials(user.displayName) : 'AD'}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-semibold text-[#0D3791] leading-tight">
              {user?.displayName ?? 'Admin'}
            </p>
            <p className="text-[10px] text-slate-400 leading-tight">
              {user?.role ?? 'Administrator'}
            </p>
          </div>
          <ChevronDown size={14} className="text-slate-400" />
        </button>
      </div>
    </header>
  );
}
