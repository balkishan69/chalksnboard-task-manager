import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main id="main-content" className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="font-heading text-[64px] leading-none text-[#F6D35B]">404</h1>
      <p className="mt-2 text-[17px] text-[#F2F4EF]">
        That page isn&apos;t on the board.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/dashboard"
          className="rounded-md border-2 border-[#1E2A28] bg-[#F6D35B] px-5 py-2.5 text-[14px] font-bold text-[#1E2A28]"
        >
          Go to Dashboard
        </Link>
        <Link
          to="/tasks"
          className="rounded-md border-2 border-[#F2F4EF]/50 px-5 py-2.5 text-[14px] font-bold text-[#F2F4EF]"
        >
          My Tasks
        </Link>
      </div>
    </main>
  );
}
