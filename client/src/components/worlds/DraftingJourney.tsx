import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../three/useReducedMotion';

interface Stage {
  code: string;
  label: string;
  summary: string;
  stampText: string;
  color: string;
  shape: 'rect' | 'circle' | 'hex' | 'double' | 'seal';
  rotate: number;
}

const STAGES: Stage[] = [
  {
    code: '01',
    label: 'Drafted',
    summary: 'Captured with a concise title, context notes, and explicit UTC due date via POST /api/tasks.',
    stampText: 'DRAFTED',
    color: '#1D2220',
    shape: 'rect',
    rotate: -7,
  },
  {
    code: '02',
    label: 'Prioritized',
    summary: 'Tagged Low, Medium, or High so MongoDB aggregation sorts urgent work to the top immediately.',
    stampText: 'PRIORITY SET',
    color: '#8A3E12',
    shape: 'hex',
    rotate: 6,
  },
  {
    code: '03',
    label: 'In Progress',
    summary: 'Moved into the active marigold drafting lane while due-distance stays pinned in tabular numerals.',
    stampText: 'ACTIVE',
    color: '#9A6B06',
    shape: 'double',
    rotate: -4,
  },
  {
    code: '04',
    label: 'Verified',
    summary: 'Updated inline and double-checked against your priorities and deadlines before closing.',
    stampText: 'CHECKED',
    color: '#9A2818',
    shape: 'circle',
    rotate: 8,
  },
  {
    code: '05',
    label: 'Completed',
    summary: 'Marked finished in one click — automatically cleared from overdue alerts and counted in completion %.',
    stampText: 'SEALED',
    color: '#0B4F3B',
    shape: 'seal',
    rotate: -5,
  },
];

function StampBadge({ stage, visible }: { stage: Stage; visible: boolean }) {
  const shapeClass =
    stage.shape === 'circle' || stage.shape === 'seal'
      ? 'rounded-full'
      : stage.shape === 'hex'
        ? 'rounded-none'
        : 'rounded-none';

  return (
    <div
      style={{
        borderColor: stage.color,
        color: stage.color,
        transform: `rotate(${stage.rotate}deg) scale(${visible ? 1 : 0.72})`,
        opacity: visible ? 0.92 : 0.14,
      }}
      className={`mix-blend-multiply border-2 px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] transition-all duration-300 ${shapeClass} ${
        stage.shape === 'double' ? 'outline outline-1 outline-offset-2' : ''
      }`}
    >
      {stage.stampText}
    </div>
  );
}

/** Desktop-pinned scroll story showing the five task lifecycle stages. */
export function DraftingJourney() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeCount, setActiveCount] = useState(1);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      setActiveCount(STAGES.length);
      return;
    }

    const mq = window.matchMedia('(min-width: 1024px)');
    if (!mq.matches) {
      setActiveCount(STAGES.length);
      return;
    }

    let cleanup: (() => void) | null = null;
    let cancelled = false;

    async function setup() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled || !containerRef.current) return;

      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: containerRef.current,
          start: 'top top',
          end: '+=1600',
          pin: true,
          scrub: 0.4,
          onUpdate: (self) => {
            const idx = Math.min(STAGES.length, Math.max(1, Math.ceil(self.progress * STAGES.length)));
            setActiveCount(idx);
          },
        });
      }, containerRef);

      cleanup = () => ctx.revert();
    }

    setup();
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [reducedMotion]);

  return (
    <section
      id="workflow"
      ref={containerRef}
      aria-label="Task drafting workflow"
      className="draft-grid scroll-mt-16 border-b border-[#D9D6CE] bg-[#F8F7F3]"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-12 px-5 py-16 sm:px-10 lg:min-h-[700px] lg:grid-cols-12">
        {/* Left: Progressive Stage Ledger */}
        <div className="lg:col-span-6">
          <h2 className="font-display-tight text-[clamp(2.8rem,6vw,5rem)] font-extrabold uppercase text-[#111110]">
            One sheet.
            <span className="block text-[#9A2818]">Five ink stamps.</span>
          </h2>
          <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-[#57554F]">
            Scroll through the lifecycle of a single task as it moves from draft to sealed
            record in MongoDB.
          </p>

          <ol className="mt-8 divide-y divide-[#D9D6CE] border-y border-[#D9D6CE]">
            {STAGES.map((stage, idx) => {
              const reached = idx < activeCount;
              return (
                <li
                  key={stage.code}
                  className={`flex items-start gap-4 py-4 transition-opacity duration-300 ${
                    reached ? 'opacity-100' : 'opacity-45'
                  }`}
                >
                  <span
                    className="font-mono-tab pt-0.5 text-[12px] font-medium"
                    style={{ color: reached ? stage.color : '#57554F' }}
                  >
                    {stage.code}
                  </span>
                  <div>
                    <h3 className="font-display text-[26px] font-bold uppercase leading-none text-[#111110]">
                      {stage.label}
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[#57554F]">
                      {stage.summary}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Right: Architectural Task Folio accumulating geometric ink marks */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-lg border border-[#111110] bg-white p-7 sm:p-10">
            <div className="flex items-center justify-between border-b border-[#D9D6CE] pb-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#57554F]">
              <span>Folio No. CNB-042</span>
              <span>{activeCount} / {STAGES.length} Marks</span>
            </div>

            <div className="mt-6">
              <p className="font-display-tight text-[42px] font-extrabold uppercase text-[#111110]">
                Plan Q1 roadmap
              </p>
              <p className="mt-3 text-[16px] leading-relaxed text-[#57554F]">
                Outline weekly milestones, confirm open priorities, and review due dates
                before Monday&apos;s standup.
              </p>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[#D9D6CE] py-4 font-mono text-[11px] uppercase tracking-[0.1em]">
              <div>
                <dt className="text-[#57554F]">Priority</dt>
                <dd className="mt-1 text-[#9A2818]">High</dd>
              </div>
              <div>
                <dt className="text-[#57554F]">Storage</dt>
                <dd className="mt-1 text-[#111110]">MongoDB Atlas / Local</dd>
              </div>
            </dl>

            {/* Stamp Grid — geometric original marks only */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              {STAGES.map((stage, idx) => (
                <StampBadge key={stage.code} stage={stage} visible={idx < activeCount} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
