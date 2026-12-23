import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { WORLDS } from '../../three/worldConfig';

/** Full-bleed color bands linking to each filtered task status view. */
export function WorldBands() {
  return (
    <section aria-label="Task world collection" className="w-full">
      <div className="border-b border-[#E0B65E] bg-[#111110] px-5 py-14 text-center sm:px-10">
        <h2 className="font-display-tight text-[clamp(2.8rem,7vw,6rem)] font-extrabold uppercase">
          <span className="text-[#FAFAF7]">Five ink chapters. </span>
          <span className="text-[#E0B65E]">Zero clutter.</span>
        </h2>
      </div>

      {WORLDS.map((world, idx) => {
        const textLeft = idx % 2 === 0;
        return (
          <div
            key={world.id}
            style={{ backgroundColor: world.inkHex, color: world.textHex }}
            className="relative overflow-hidden"
          >
            {/* Giant watermark behind headline (AA large-text contrast verified) */}
            <span
              aria-hidden="true"
              className="font-display-tight pointer-events-none absolute right-6 bottom-0 select-none text-[clamp(5rem,18vw,16rem)] font-extrabold uppercase opacity-90"
              style={{ color: world.watermarkHex }}
            >
              {world.giantWord}
            </span>

            <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-5 py-16 sm:px-10 lg:grid-cols-12 lg:py-20">
              <div
                className={
                  textLeft ? 'lg:col-span-6 lg:order-1' : 'lg:col-span-6 lg:order-2'
                }
              >
                <p
                  className="font-mono text-[11px] uppercase tracking-[0.18em]"
                  style={{ color: world.accentHex }}
                >
                  {world.index} — {world.label}
                </p>
                <h3 className="font-display-tight mt-2 text-[clamp(2.6rem,5.5vw,4.6rem)] font-extrabold uppercase">
                  {world.tagline}
                </h3>
                <p
                  className="mt-4 max-w-lg text-[17px] leading-relaxed"
                  style={{ color: world.mutedHex }}
                >
                  {world.description}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    to={`/dashboard${world.filterQuery}`}
                    className="inline-flex items-center gap-2 border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity hover:opacity-85"
                    style={{
                      backgroundColor: world.textHex,
                      color: world.inkHex,
                      borderColor: world.textHex,
                    }}
                  >
                    {world.ctaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-opacity hover:opacity-80"
                    style={{
                      borderColor: world.isLightInk
                        ? 'rgba(17,17,16,0.45)'
                        : 'rgba(250,250,247,0.45)',
                      color: world.textHex,
                    }}
                  >
                    Start Free Board
                  </Link>
                </div>
              </div>

              <div
                className={`flex justify-center ${
                  textLeft ? 'lg:col-span-6 lg:order-2' : 'lg:col-span-6 lg:order-1'
                }`}
              >
                <img
                  src={world.fallbackImage}
                  alt={`${world.label} procedural 3D sculpture`}
                  loading="lazy"
                  className="h-[240px] w-[240px] object-contain sm:h-[320px] sm:w-[320px]"
                />
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
