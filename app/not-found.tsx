import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto max-w-3xl rounded-2xl border border-white/10 bg-slate-900 p-10 text-center">
        <p className="text-xs font-black uppercase tracking-[0.34em] text-emerald-300">404</p>
        <h1 className="mt-6 text-5xl font-black leading-none md:text-7xl">
          Page not found
        </h1>
        <p className="mt-6 text-base leading-8 text-slate-300 md:text-lg">
          That page is not part of DealFlow. Head back to the dashboard to search, analyze,
          and save real estate deals.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-8 py-4 text-xs font-black uppercase tracking-[0.22em] text-slate-950 transition hover:bg-emerald-400"
          >
            Back to DealFlow
          </Link>
        </div>
      </div>
    </main>
  );
}
