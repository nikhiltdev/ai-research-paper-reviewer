import { Menu } from "lucide-react";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function DashboardHeader({
  user,
  onMenuClick,
  title = "Research dashboard",
}) {
  const displayName = user?.fullname || "Researcher";

  return (
    <header className="flex min-h-[76px] items-center justify-between border-b border-slate-200/80 bg-white px-5 sm:px-8 lg:px-10">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
          aria-label="Open navigation"
          onClick={onMenuClick}
        >
          <Menu size={19} />
        </button>
        <div>
          <p className="text-[11px] font-medium text-slate-400">Your workspace</p>
          <h1 className="mt-0.5 text-sm font-semibold tracking-tight text-slate-800">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-xs font-semibold text-slate-800">{displayName}</p>
          <p className="mt-0.5 max-w-48 truncate text-[11px] text-slate-400">
            {user?.email || "Signed-in researcher"}
          </p>
        </div>
        <div
          className="grid size-10 shrink-0 place-items-center rounded-full bg-teal-100 text-xs font-semibold text-teal-800 ring-4 ring-teal-50"
          aria-label={`Profile for ${displayName}`}
          title={displayName}
        >
          {getInitials(displayName) || "R"}
        </div>
      </div>
    </header>
  );
}
