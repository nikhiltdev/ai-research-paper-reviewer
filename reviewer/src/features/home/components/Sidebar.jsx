import {
  BookOpenCheck,
  ClipboardCheck,
  Files,
  LayoutDashboard,
  LogOut,
  UserRound,
  X,
} from "lucide-react";
import { Link, NavLink } from "react-router";

const navigation = [
  { label: "Dashboard", to: "/home", icon: LayoutDashboard },
  { label: "My documents", to: "/documents", icon: Files },
  { label: "AI reviews", to: "/reviews", icon: ClipboardCheck },
  { label: "Profile", to: "/profile", icon: UserRound },
];

function SidebarContent({
  onLogout,
  isLoggingOut,
  onClose,
}) {
  return (
    <>
      <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
        <Link
          to="/home"
          className="flex items-center gap-3"
          onClick={onClose}
        >
          <span className="grid size-10 place-items-center rounded-xl bg-teal-700 text-white shadow-sm shadow-teal-900/15">
            <BookOpenCheck size={20} strokeWidth={1.8} />
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-tight text-slate-900">
              Paperwise
            </span>
            <span className="mt-0.5 block text-[9px] font-semibold tracking-[0.16em] text-slate-400">
              RESEARCH WORKSPACE
            </span>
          </span>
        </Link>
        {onClose && (
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 md:hidden"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={19} />
          </button>
        )}
      </div>

      <div className="px-4 pt-8">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">
          Workspace
        </p>
        <nav className="space-y-1" aria-label="Main navigation">
          {navigation.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${
                  isActive
                    ? "bg-teal-50 text-teal-800"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                  {isActive && (
                    <span className="ml-auto size-1.5 rounded-full bg-teal-600" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-auto border-t border-slate-100 p-4">
        <div className="mb-4 rounded-xl bg-slate-50 px-3 py-3">
          <p className="text-xs font-medium text-slate-700">Research, organized.</p>
          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            Keep your papers and AI insights in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
        >
          <LogOut size={18} strokeWidth={1.8} />
          <span>{isLoggingOut ? "Signing out..." : "Log out"}</span>
        </button>
      </div>
    </>
  );
}

export default function Sidebar({
  onLogout,
  isLoggingOut,
  mobileOpen,
  onMobileClose,
}) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white md:flex">
        <SidebarContent onLogout={onLogout} isLoggingOut={isLoggingOut} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/30"
            aria-label="Close navigation"
            onClick={onMobileClose}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(82vw,300px)] flex-col border-r border-slate-200 bg-white shadow-xl">
            <SidebarContent
              onLogout={onLogout}
              isLoggingOut={isLoggingOut}
              onClose={onMobileClose}
            />
          </aside>
        </div>
      )}
    </>
  );
}
