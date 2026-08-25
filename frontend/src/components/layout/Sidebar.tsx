"use client";
import { createContext, useContext, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NavLink, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    ShoppingBag,
    Tag,
    Briefcase,
    Settings,
    Database,
    LogOut,
    Menu,
    X,
    Sun,
    Moon,
    Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useSettingsContext } from "@/features/settings/context/SettingsContext";
import { toast } from "sonner";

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
    if (!ctx) throw new Error("useSidebar must be inside SidebarProvider");
    return ctx;
}

/* ────────────────────────────────────────────
   Provider
──────────────────────────────────────────── */
function SidebarProvider({ children, defaultOpen = false }: { children: ReactNode; defaultOpen?: boolean }) {
    const [open, setOpen] = useState(defaultOpen);
    return <SidebarContext.Provider value={{ open, setOpen, animate: true }}>{children}</SidebarContext.Provider>;
}

/* ────────────────────────────────────────────
   Desktop sidebar body
──────────────────────────────────────────── */
function DesktopSidebar({ children, className }: { children: ReactNode; className?: string }) {
    const { open, setOpen, animate } = useSidebar();
    return (
        <motion.div
            className={cn(
                "hidden md:flex flex-col flex-shrink-0 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60 overflow-hidden relative shadow-sm transition-colors duration-200",
                className,
            )}
            style={{ margin: "12px 0 12px 12px", borderRadius: "16px", height: "calc(100% - 24px)" }}
            animate={{ width: animate ? (open ? "220px" : "60px") : "220px" }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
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
            <button
                className="fixed top-5 left-4 z-50 md:hidden flex items-center justify-center w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm"
                onClick={() => setOpen(true)}
            >
                <Menu size={16} className="text-[#0D3791] dark:text-blue-400" />
            </button>

            <AnimatePresence>
                {open && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden"
                            onClick={() => setOpen(false)}
                        />
                        <motion.div
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ duration: 0.25, ease: "easeInOut" }}
                            className="fixed inset-y-0 left-0 z-50 w-[220px] bg-white dark:bg-slate-800 border-r border-slate-100 dark:border-slate-700 flex flex-col md:hidden shadow-xl"
                        >
                            <button
                                className="absolute top-4 right-3 flex items-center justify-center w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400"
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
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative",
                    isActive
                        ? "bg-[#EBF0FB] dark:bg-blue-950/60 text-[#0D3791] dark:text-blue-300 font-semibold"
                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 hover:text-[#0D3791] dark:hover:text-blue-300",
                )
            }
        >
            {({ isActive }) => (
                <>
                    <span
                        className={cn(
                            "flex-shrink-0 transition-colors",
                            isActive
                                ? "text-[#0D3791] dark:text-blue-300"
                                : "text-slate-400 dark:text-slate-500 group-hover:text-[#0D3791] dark:group-hover:text-blue-300",
                        )}
                    >
                        {icon}
                    </span>
                    <motion.span
                        animate={{
                            opacity: animate ? (open ? 1 : 0) : 1,
                            width: animate ? (open ? "auto" : 0) : "auto",
                        }}
                        transition={{ duration: 0.2 }}
                        className={cn(
                            "text-sm font-medium whitespace-nowrap overflow-hidden",
                            isActive
                                ? "text-[#0D3791] dark:text-blue-300"
                                : "text-slate-600 dark:text-slate-300 group-hover:text-[#0D3791] dark:group-hover:text-blue-300",
                        )}
                    >
                        {label}
                    </motion.span>
                    {!open && isActive && (
                        <span className="absolute right-1 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[#0D3791] dark:bg-blue-400" />
                    )}
                </>
            )}
        </NavLink>
    );
}

/* ────────────────────────────────────────────
   Sidebar Brand
──────────────────────────────────────────── */
function SidebarBrand() {
    const { open, animate } = useSidebar();
    const { settings } = useSettingsContext();

    const shopName = settings.shopName || "Ahmad Tailors";
    const initials =
        shopName
            .split(" ")
            .filter(Boolean)
            .map(w => w[0].toUpperCase())
            .slice(0, 2)
            .join("") || "AT";

    return (
        <div className="flex items-center gap-2 px-3 py-4 border-b border-slate-100 dark:border-slate-700/80 min-h-[56px]">
            <span className="font-black text-[#0D3791] dark:text-blue-400 text-sm tracking-tight flex-shrink-0 w-[36px] text-center">
                {initials}
            </span>
            <motion.div
                animate={{ opacity: animate ? (open ? 1 : 0) : 1, width: animate ? (open ? "auto" : 0) : "auto" }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
            >
                <p className="text-sm font-bold text-[#0D3791] dark:text-blue-400 whitespace-nowrap leading-tight">
                    {shopName}
                </p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap leading-tight">
                    Management System
                </p>
            </motion.div>
        </div>
    );
}

/* ────────────────────────────────────────────
   Nav items
──────────────────────────────────────────── */
const NAV_ITEMS = [
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard size={18} /> },
    { label: "Customers", path: "/customers", icon: <Users size={18} /> },
    { label: "Orders", path: "/orders", icon: <ShoppingBag size={18} /> },
    { label: "Categories", path: "/categories", icon: <Tag size={18} /> },
    { label: "Workers", path: "/workers", icon: <Briefcase size={18} /> },
    { label: 'Users',        path: '/users',         icon: <Shield size={18} />, adminOnly: true },
    { label: "Settings", path: "/settings", icon: <Settings size={18} />, adminOnly: true },
    { label: 'Backup',      path: '/backup',        icon: <Database size={18} />, adminOnly: true },
];

/* ────────────────────────────────────────────
   User profile row at bottom
──────────────────────────────────────────── */
function SidebarUserRow() {
    const { open, animate } = useSidebar();
    const { user, logout } = useAuth();
    const { draftSettings, toggleTheme } = useSettingsContext();
    const navigate = useNavigate();

    const isDark = draftSettings.theme === "Dark";

    const handleLogout = () => {
        logout();
        toast.success("Logged out");
        navigate("/", { replace: true });
    };

    return (
        <div className="border-t border-slate-100 dark:border-slate-700/80 px-2 py-3 space-y-1">
            {/* {user && (
        <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-700/60 mb-1">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{user.name}</p>
          <span className="inline-block text-[10px] font-semibold text-[#0D3791] dark:text-blue-400 uppercase tracking-wider">
            {user.role}
          </span>
        </div>
      )} */}

            <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-all text-xs font-medium cursor-pointer"
                title="Toggle Light / Dark Mode"
            >
                {isDark ? (
                    <Sun size={17} className="flex-shrink-0 text-amber-400" />
                ) : (
                    <Moon size={17} className="flex-shrink-0 text-slate-600 dark:text-slate-300" />
                )}
                <motion.span
                    animate={{ opacity: animate ? (open ? 1 : 0) : 1, width: animate ? (open ? "auto" : 0) : "auto" }}
                    transition={{ duration: 0.2 }}
                    className="text-xs font-semibold whitespace-nowrap overflow-hidden text-slate-700 dark:text-slate-200"
                >
                    {isDark ? "Light Mode ☀️" : "Dark Mode 🌙"}
                </motion.span>
            </button>

            <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-[#7F0B0B] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all text-xs font-medium cursor-pointer"
            >
                <LogOut size={17} className="flex-shrink-0 text-[#7F0B0B] dark:text-red-400" />
                <motion.span
                    animate={{ opacity: animate ? (open ? 1 : 0) : 1, width: animate ? (open ? "auto" : 0) : "auto" }}
                    transition={{ duration: 0.2 }}
                    className="text-xs font-semibold whitespace-nowrap overflow-hidden text-[#7F0B0B] dark:text-red-400"
                >
                    Logout
                </motion.span>
            </button>
        </div>
    );
}

/* ────────────────────────────────────────────
   Full sidebar content
──────────────────────────────────────────── */
function SidebarContent() {
    const { isAdmin } = useAuth();
    const visibleItems = NAV_ITEMS.filter(item => !item.adminOnly || isAdmin);

    return (
        <>
            <SidebarBrand />
            <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
                <p className="px-3 mb-2 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest select-none">
                    Menu
                </p>
                {visibleItems.map(item => (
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
            <DesktopSidebar className="h-full">
                <SidebarContent />
            </DesktopSidebar>
            <MobileSidebar>
                <SidebarContext.Provider value={{ open: true, setOpen: () => {}, animate: false }}>
                    <SidebarContent />
                </SidebarContext.Provider>
            </MobileSidebar>
        </SidebarProvider>
    );
}
