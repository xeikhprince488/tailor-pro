"use client";
import { createContext, useContext, useState, useRef, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, ShoppingBag, Tag,
  Layers, BarChart2, Settings, Database, LogOut, Menu, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

/* ────────────────────────────────────────────
   Context
──────────────────────────────────────────── */
interface SidebarContextValue {
  open: boolean;
  setOpen: (v: boolean) => void;
  animate: boolean;
}
const SidebarContext = createContext<SidebarContextValue | null>(null);
function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error('useSidebar must be inside SidebarProvider');
  return ctx;
}

/* ────────────────────────────────────────────
   Provider (manages open state + hover)
──────────────────────────────────────────── */
function SidebarProvider({ children, defaultOpen = false }: { children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <SidebarContext.Provider value={{ open, setOpen, animate: true }}>
      {children}
    </SidebarContext.Provider>
  );
}

/* ────────────────────────────────────────────
   Desktop sidebar body
──────────────────────────────────────────── */
function DesktopSidebar({ children, className }: { children: ReactNode; className?: string }) {
  const { open, setOpen, animate } = useSidebar();
  return (
    <motion.div
      className={cn(
        'hidden md:flex flex-col flex-shrink-0 bg-white overflow-hidden relative shadow-sm',
        className
      )}
      style={{ margin: '12px 0 12px 12px', borderRadius: '16px', height: 'calc(100% - 24px)' }}
      animate={{ width: animate ? (open ? '220px' : '60px') : '220px' }}
      transition={{ duration: 0.25, ease: 'easeInOut' }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {children}
    </motion.div>
  );
}

/* ────────────────────────────────────────────
   Mobile overlay drawer
──────────────────────────────────────────── */
function MobileSidebar({ children }: { children: ReactNode }) {
  const { open, setOpen } = useSidebar();
  return (
    <>
      {/* Hamburger — positioned so it doesn't overlap page heading */}
      <button
        className="fixed top-5 left-4 z-50 md:hidden flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-slate-200 shadow-sm"
        onClick={() => setOpen(true)}
      >
        <Menu size={16} className="text-[#0D3791]" />
      </button>

      {/* Drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40 md:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: 'easeInOut' }}
              className="fixed inset-y-0 left-0 z-50 w-[220px] bg-white border-r border-slate-100 flex flex-col md:hidden shadow-xl"
            >
              <button
                className="absolute top-4 right-3 flex items-center justify-center w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-500"
                onClick={() => setOpen(false)}
              >
                <X size={15} />
              </button>
              {children}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/* ────────────────────────────────────────────
   Sidebar Link
──────────────────────────────────────────── */
interface SidebarLinkProps {
  icon: ReactNode;
  label: string;
  path: string;
}

function SidebarLink({ icon, label, path }: SidebarLinkProps) {
  const { open, animate } = useSidebar();

  return (
    <NavLink
      to={path}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative',
          isActive
            ? 'bg-[#EBF0FB] text-[#0D3791]'
            : 'text-slate-500 hover:bg-slate-50 hover:text-[#0D3791]'
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className={cn('flex-shrink-0 transition-colors', isActive ? 'text-[#0D3791]' : 'text-slate-400 group-hover:text-[#0D3791]')}>
            {icon}
          </span>
          <motion.span
            animate={{ opacity: animate ? (open ? 1 : 0) : 1, width: animate ? (open ? 'auto' : 0) : 'auto' }}
            transition={{ duration: 0.2 }}
            className={cn(
              'text-sm font-medium whitespace-nowrap overflow-hidden',
              isActive ? 'text-[#0D3791]' : 'text-slate-600 group-hover:text-[#0D3791]'
            )}
          >
            {label}
          </motion.span>
          {/* Active dot indicator when collapsed */}
          {!open && isActive && (
            <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[#0D3791]" />
          )}
        </>
      )}
    </NavLink>
  );
}

/* ────────────────────────────────────────────
   Sidebar Logo / Brand
──────────────────────────────────────────── */
function SidebarBrand() {
  const { open, animate } = useSidebar();
  return (
    <div className="flex items-center gap-2 px-3 py-4 border-b border-slate-100 min-h-[56px]">
      {/* TP mark — always visible, no bg, dark text */}
      <span className="font-black text-[#0D3791] text-sm tracking-tight flex-shrink-0 w-[36px] text-center">
        TP
      </span>
      <motion.div
        animate={{ opacity: animate ? (open ? 1 : 0) : 1, width: animate ? (open ? 'auto' : 0) : 'auto' }}
        transition={{ duration: 0.2 }}
        className="overflow-hidden"
      >
        <p className="text-sm font-bold text-[#0D3791] whitespace-nowrap leading-tight">Tailor Pro</p>
        <p className="text-[10px] text-slate-400 whitespace-nowrap leading-tight">Management System</p>
      </motion.div>
    </div>
  );
}

/* ────────────────────────────────────────────
   Nav items
──────────────────────────────────────────── */
const NAV_ITEMS = [
  { label: 'Dashboard',    path: '/dashboard',     icon: <LayoutDashboard size={18} /> },
  { label: 'Customers',   path: '/customers',     icon: <Users size={18} /> },
  { label: 'Orders',      path: '/orders',        icon: <ShoppingBag size={18} /> },
  { label: 'Categories',  path: '/categories',    icon: <Tag size={18} /> },
  { label: 'Sub-cats',    path: '/subcategories', icon: <Layers size={18} /> },
  { label: 'Reports',     path: '/reports',       icon: <BarChart2 size={18} /> },
  { label: 'Settings',    path: '/settings',      icon: <Settings size={18} /> },
  { label: 'Backup',      path: '/backup',        icon: <Database size={18} /> },
];

/* ────────────────────────────────────────────
   User profile row at bottom
──────────────────────────────────────────── */
function SidebarUserRow() {
  const { open, animate } = useSidebar();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success('Logged out');
    navigate('/', { replace: true });
  };

  return (
    <div className="border-t border-slate-100 px-2 py-3">
      {/* Logout only — red icon, label appears on expand */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[#7F0B0B] hover:bg-red-50 transition-all"
      >
        <LogOut size={18} className="flex-shrink-0 text-[#7F0B0B]" />
        <motion.span
          animate={{ opacity: animate ? (open ? 1 : 0) : 1, width: animate ? (open ? 'auto' : 0) : 'auto' }}
          transition={{ duration: 0.2 }}
          className="text-sm font-medium whitespace-nowrap overflow-hidden text-[#7F0B0B]"
        >
          Logout
        </motion.span>
      </button>
    </div>
  );
}

/* ────────────────────────────────────────────
   Full sidebar content (shared between desktop + mobile)
──────────────────────────────────────────── */
function SidebarContent() {
  return (
    <>
      <SidebarBrand />
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
        <p className="px-3 mb-2 text-[9px] font-bold text-slate-400 uppercase tracking-widest select-none">
          Menu
        </p>
        {NAV_ITEMS.map((item) => (
          <SidebarLink key={item.path} {...item} />
        ))}
      </nav>
      <SidebarUserRow />
    </>
  );
}

/* ────────────────────────────────────────────
   Public export: Sidebar
──────────────────────────────────────────── */
export function Sidebar() {
  return (
    <SidebarProvider defaultOpen={false}>
      {/* Desktop */}
      <DesktopSidebar className="h-full">
        <SidebarContent />
      </DesktopSidebar>

      {/* Mobile */}
      <MobileSidebar>
        {/* Mobile uses static width so no animation context needed */}
        <SidebarContext.Provider value={{ open: true, setOpen: () => {}, animate: false }}>
          <SidebarContent />
        </SidebarContext.Provider>
      </MobileSidebar>
    </SidebarProvider>
  );
}
