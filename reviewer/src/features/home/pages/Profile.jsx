import { useState } from "react";
import { Link } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { ArrowLeft, Mail, UserRound } from "lucide-react";
import { updateUserProfile } from "../../auth/state/auth.state.js";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export default function Profile() {
  const dispatch = useDispatch();
  const { user, profileStatus, profileError, profileSuccess } = useSelector(
    (state) => state.auth,
  );
  const [fullname, setFullname] = useState(user?.fullname || "");

  async function handleSubmit(event) {
    event.preventDefault();
    if (profileStatus === "loading") return;
    await dispatch(updateUserProfile({ fullname }));
  }

  return (
    <main className="mx-auto max-w-[1000px] px-4 py-6 sm:px-7 sm:py-8 lg:px-10">
      <div className="mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.13em] text-teal-700">
          Account
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Profile
        </h2>
        <p className="mt-1.5 text-xs text-slate-500">
          Your account information.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]">
        <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
          <div className="flex items-center gap-4">
            <div className="grid size-14 shrink-0 place-items-center rounded-full bg-teal-100 text-lg font-semibold text-teal-800 ring-4 ring-teal-50">
              {getInitials(user?.fullname || "") || <UserRound size={22} />}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-slate-900">
                {user?.fullname || "Profile unavailable"}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Research workspace account
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100 px-5 sm:px-7">
          <form onSubmit={handleSubmit} className="space-y-4 py-4">
            <label className="grid gap-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Full name
              <input
                type="text"
                value={fullname}
                onChange={(event) => setFullname(event.target.value)}
                minLength={2}
                maxLength={100}
                required
                autoComplete="name"
                className="h-10 rounded-lg border border-slate-200 px-3 text-xs font-medium normal-case tracking-normal text-slate-700 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
              />
            </label>
            {profileError && (
              <p className="text-xs text-rose-700" role="alert">
                {profileError}
              </p>
            )}
            {profileSuccess && (
              <p className="text-xs text-emerald-700" role="status">
                {profileSuccess}
              </p>
            )}
            <button
              type="submit"
              disabled={
                profileStatus === "loading" ||
                fullname.trim() === (user?.fullname || "")
              }
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {profileStatus === "loading" ? "Saving..." : "Save changes"}
            </button>
          </form>

          <div className="flex items-center gap-3 py-4">
            <span className="grid size-9 place-items-center rounded-lg bg-slate-50 text-slate-500">
              <Mail size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Email address
              </p>
              <p className="mt-1 truncate text-xs font-medium text-slate-700">
                {user?.email || "Not available"}
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-7">
          <Link
            to="/home"
            className="inline-flex items-center gap-2 text-xs font-semibold text-teal-800 hover:text-teal-950"
          >
            <ArrowLeft size={14} />
            Back to dashboard
          </Link>
        </div>
      </section>
    </main>
  );
}
