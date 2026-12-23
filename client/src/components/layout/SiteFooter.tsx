import { Link } from 'react-router-dom';
import { CircularStampSeal } from '../ui/BrandMark';

export function SiteFooter() {
  return (
    <footer className="relative z-20 overflow-hidden bg-[#163D30] text-[#FAFAF7]">
      <div className="mx-auto max-w-[1440px] border-x border-[#FAFAF7]/12 px-6 pt-16 pb-10 sm:px-10">
        <div className="grid grid-cols-1 items-start gap-10 border-b border-[#FAFAF7]/15 pb-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="font-display-tight text-[clamp(2.8rem,6.5vw,5.6rem)] font-bold uppercase text-[#FAFAF7]">
              Clear boards.
              <span className="block text-[#E0B65E]">Steady days.</span>
            </h2>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-[#CFE6DD]">
              A full-stack MERN task tracker built with Express, MongoDB, JWT auth, and a
              Three.js interface.
            </p>
          </div>
          <div className="flex lg:col-span-4 lg:justify-end">
            <CircularStampSeal className="h-36 w-36 sm:h-44 sm:w-44" />
          </div>
        </div>

        {/* Giant AA-verified wordmark (#73AE9B on #163D30 >= 4.6:1 contrast) */}
        <div
          aria-hidden="true"
          className="select-none overflow-hidden border-b border-[#FAFAF7]/15 py-6"
        >
          <p className="font-display-tight text-center text-[clamp(3.6rem,14.5vw,13.5rem)] font-extrabold uppercase tracking-[-0.03em] text-[#73AE9B]">
            CHALKSNBOARD
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 pt-10 text-sm sm:grid-cols-4">
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E0B65E]">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-[#CFE6DD]">
              <li><a href="/#worlds" className="hover:text-[#FAFAF7]">Task Worlds</a></li>
              <li><a href="/#turntable" className="hover:text-[#FAFAF7]">Walnut Turntable</a></li>
              <li><a href="/#workflow" className="hover:text-[#FAFAF7]">Drafting Journey</a></li>
            </ul>
          </div>
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E0B65E]">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-[#CFE6DD]">
              <li><Link to="/register" className="hover:text-[#FAFAF7]">Create Account</Link></li>
              <li><Link to="/login" className="hover:text-[#FAFAF7]">Sign In</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#FAFAF7]">Task Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E0B65E]">
              REST API
            </h3>
            <ul className="mt-4 space-y-2.5 font-mono text-[12px] text-[#CFE6DD]">
              <li>POST /api/auth/register</li>
              <li>GET /api/tasks</li>
              <li>GET /api/dashboard</li>
              <li>GET /api/quote</li>
            </ul>
          </div>
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E0B65E]">
              Stack
            </h3>
            <ul className="mt-4 space-y-2.5 text-[#CFE6DD]">
              <li>React 19 · Vite · TS</li>
              <li>Node.js · Express · JWT</li>
              <li>MongoDB · Mongoose</li>
              <li>Three.js · GSAP · Lenis</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#FAFAF7]/12 pt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-[#CFE6DD] sm:flex-row sm:items-center">
          <span>ChalksNBoard Task Management</span>
          <span>MERN Stack · 2026</span>
        </div>
      </div>
    </footer>
  );
}
