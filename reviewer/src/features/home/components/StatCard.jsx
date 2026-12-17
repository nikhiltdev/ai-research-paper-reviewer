export default function StatCard({ label, value, detail, icon: Icon }) {
  return (
    <article className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.02]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <span className="grid size-10 place-items-center rounded-lg bg-teal-50 text-teal-700">
          <Icon size={19} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-slate-400">{detail}</p>
    </article>
  );
}
