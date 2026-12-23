import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main id="main-content" className="draft-grid flex min-h-[70vh] items-center justify-center px-6 py-20">
      <div className="max-w-lg text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9A2818]">
          Error 404
        </p>
        <h1 className="font-display-tight mt-2 text-[clamp(3.6rem,9vw,6.2rem)] font-extrabold uppercase text-[#111110]">
          Blank slate.
        </h1>
        <p className="mt-4 text-[17px] text-[#57554F]">
          The page you requested is not in the ChalksNBoard index.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            to="/"
            className="border border-[#111110] bg-[#1D2220] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7]"
          >
            Return Home
          </Link>
          <Link
            to="/dashboard"
            className="border border-[#111110] px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110]"
          >
            Open Board
          </Link>
        </div>
      </div>
    </main>
  );
}
