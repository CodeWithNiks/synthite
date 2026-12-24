import React from 'react';

/** Big truck wheel: solid tyre with tread, rim, lug nuts and a spinning hub (white line art). */
function Wheel({ cx, cy = 244, r = 36 }) {
  const lugs = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} className="bp-line bp-solid bp-draw" pathLength="1" />
      <circle cx={cx} cy={cy} r={r - 4} className="bp-tread" />
      <circle cx={cx} cy={cy} r={r * 0.62} className="bp-line bp-thin" />
      <circle cx={cx} cy={cy} r={r * 0.5} className="bp-line bp-faint" />
      <g className="bp-wheel">
        {lugs.map((deg) => (
          <circle
            key={deg}
            cx={cx + r * 0.36 * Math.cos((deg * Math.PI) / 180)}
            cy={cy + r * 0.36 * Math.sin((deg * Math.PI) / 180)}
            r={1.7}
            className="bp-fill"
          />
        ))}
        <circle cx={cx} cy={cy} r={r * 0.18} className="bp-line bp-thin" />
        <line x1={cx - r * 0.18} y1={cy} x2={cx + r * 0.18} y2={cy} className="bp-line bp-thin" />
      </g>
    </g>
  );
}

/**
 * Side view, facing right: European cab-over tractor pulling a 40 ft container
 * on a tri-axle skeletal trailer.
 */
function TruckSide() {
  const ribs = [];
  for (let x = 62; x < 704; x += 12) ribs.push(x);
  return (
    <svg viewBox="0 0 980 300" className="w-full h-full overflow-visible" aria-hidden="true">
      <g className="bp-truck">
        {/* speed lines */}
        <g className="bp-speed">
          <line x1="0" y1="90" x2="14" y2="90" className="bp-line bp-thin" />
          <line x1="2" y1="130" x2="16" y2="130" className="bp-line bp-thin" />
          <line x1="0" y1="170" x2="12" y2="170" className="bp-line bp-thin" />
        </g>

        {/* ── 40 ft container ── */}
        <rect x="40" y="4" width="676" height="204" className="bp-line bp-soft bp-draw" pathLength="1" />
        <line x1="40" y1="16" x2="716" y2="16" className="bp-line bp-thin bp-draw" pathLength="1" />
        <line x1="40" y1="196" x2="716" y2="196" className="bp-line bp-thin bp-draw" pathLength="1" />
        <line x1="54" y1="4" x2="54" y2="208" className="bp-line bp-thin" />
        <line x1="702" y1="4" x2="702" y2="208" className="bp-line bp-thin" />
        {ribs.map((x) => (
          <line key={x} x1={x} y1="20" x2={x} y2="192" className="bp-line bp-faint" />
        ))}
        {[
          [40, 4], [702, 4], [40, 196], [702, 196],
        ].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="14" height="12" className="bp-line bp-thin" />
        ))}

        {/* ── Skeletal trailer ── */}
        <path d="M28 208 L738 208 L738 220 L650 220 L638 228 L28 228 Z" className="bp-line bp-draw" pathLength="1" />
        <line x1="28" y1="218" x2="640" y2="218" className="bp-line bp-faint" />
        {/* rear light bar + under-run guard */}
        <rect x="26" y="228" width="34" height="10" className="bp-line bp-thin" />
        <rect x="28" y="230" width="10" height="6" className="bp-fill" />
        <line x1="40" y1="238" x2="40" y2="262" className="bp-line bp-thin" />
        <line x1="30" y1="262" x2="70" y2="262" className="bp-line bp-thin" />
        {/* side guard rail between legs and wheels */}
        <rect x="360" y="234" width="200" height="14" className="bp-line bp-thin bp-draw" pathLength="1" />
        <line x1="360" y1="241" x2="560" y2="241" className="bp-line bp-faint" />
        {/* landing gear */}
        <line x1="590" y1="228" x2="590" y2="274" className="bp-line" />
        <line x1="600" y1="228" x2="600" y2="274" className="bp-line bp-thin" />
        <rect x="582" y="274" width="26" height="6" className="bp-line bp-thin" />
        <line x1="600" y1="244" x2="614" y2="244" className="bp-line bp-thin" />
        {/* flat mudguard over the axles */}
        <path d="M120 212 L120 204 L342 204 L342 212" className="bp-line bp-thin" />
        <Wheel cx={152} />
        <Wheel cx={232} />
        <Wheel cx={312} />

        {/* ── Cab-over tractor (faces right) ── */}
        <rect x="660" y="232" width="290" height="12" className="bp-line bp-draw" pathLength="1" />
        <path d="M692 220 L744 220 L740 232 L696 232 Z" className="bp-line bp-thin" />
        {/* exhaust stack + silencer + smoke */}
        <g className="bp-smoke">
          <circle cx="741" cy="12" r="6" />
          <circle cx="741" cy="12" r="6" />
          <circle cx="741" cy="12" r="6" />
          <circle cx="741" cy="12" r="6" />
        </g>
        {/* pipe: full tube with an angled cut tip */}
        <path d="M735 232 L735 22 L747 13 L747 232 Z" className="bp-line bp-solid bp-draw" pathLength="1" />
        <line x1="735" y1="30" x2="747" y2="30" className="bp-line bp-thin" />
        <line x1="741" y1="34" x2="741" y2="96" className="bp-line bp-faint" />
        <line x1="741" y1="174" x2="741" y2="228" className="bp-line bp-faint" />
        {/* brackets to the cab */}
        <line x1="747" y1="60" x2="756" y2="60" className="bp-line bp-thin" />
        <line x1="747" y1="200" x2="756" y2="200" className="bp-line bp-thin" />
        {/* silencer with clamps and heat-shield slots */}
        <rect x="730" y="100" width="22" height="70" rx="5" className="bp-line bp-solid bp-draw" pathLength="1" />
        <rect x="728" y="97" width="26" height="6" rx="2" className="bp-line bp-thin bp-solid" />
        <rect x="728" y="167" width="26" height="6" rx="2" className="bp-line bp-thin bp-solid" />
        {[112, 122, 132, 142, 152].map((y) => (
          <line key={y} x1="734" y1={y} x2="748" y2={y} className="bp-line bp-faint" />
        ))}
        {/* cab body: tall flat-front cab-over with high roof */}
        <path
          d="M762 232 L762 44 Q762 26 780 26 L904 26 Q924 26 928 46 L940 120 L946 206 L946 232 Z"
          className="bp-line bp-soft bp-draw"
          pathLength="1"
        />
        {/* roof line + side deflector */}
        <line x1="770" y1="40" x2="920" y2="40" className="bp-line bp-faint" />
        <path d="M762 50 L752 58 L752 196 L762 204" className="bp-line bp-thin" />
        {/* side air intake grille behind the door */}
        {[96, 106, 116, 126, 136, 146].map((y) => (
          <line key={y} x1="770" y1={y} x2="800" y2={y} className="bp-line bp-faint" />
        ))}
        <rect x="766" y="90" width="38" height="62" className="bp-line bp-thin" />
        {/* door with large side window, handle */}
        <path d="M818 48 L818 210 L914 210 L914 48" className="bp-line bp-thin bp-draw" pathLength="1" />
        <path d="M826 56 L904 56 L912 122 L826 122 Z" className="bp-line bp-thin" />
        <line x1="824" y1="64" x2="824" y2="140" className="bp-line bp-faint" />
        <line x1="890" y1="150" x2="904" y2="150" className="bp-line" />
        {/* steps */}
        <rect x="846" y="214" width="34" height="5" className="bp-line bp-thin" />
        <rect x="846" y="224" width="34" height="5" className="bp-line bp-thin" />
        {/* front: grille slats, headlight, bumper */}
        {[148, 158, 168, 178].map((y) => (
          <line key={y} x1="930" y1={y} x2="944" y2={y} className="bp-line bp-faint" />
        ))}
        <rect x="926" y="190" width="18" height="10" className="bp-light" />
        <rect x="918" y="210" width="34" height="22" className="bp-line" />
        {/* mirror */}
        <line x1="928" y1="70" x2="950" y2="62" className="bp-line bp-thin" />
        <rect x="948" y="48" width="8" height="38" className="bp-line bp-thin" />
        {/* side skirt / fuel tank between the axles */}
        <rect x="770" y="200" width="44" height="30" rx="6" className="bp-line bp-thin" />
        {/* wheel arches */}
        <path d="M676 232 Q676 198 718 198 Q760 198 760 232" className="bp-line bp-thin bp-draw" pathLength="1" />
        <path d="M842 232 Q842 198 884 198 Q926 198 926 232" className="bp-line bp-thin bp-draw" pathLength="1" />
        <Wheel cx={718} />
        <Wheel cx={884} />
      </g>

      {/* road */}
      <line x1="0" y1="280" x2="980" y2="280" className="bp-line" />
      <line x1="0" y1="292" x2="980" y2="292" className="bp-road" />
    </svg>
  );
}

/**
 * Login page hero (left half, lg+ screens): blueprint panel with an animated white line-art
 * container truck driving to the right (lines draw in, wheels turn, road moves, exhaust smokes).
 */
export function LoginTruckHero() {
  return (
    <aside className="uws-blueprint hidden lg:flex lg:w-1/2 shrink-0 lg:sticky lg:top-0 lg:h-screen relative overflow-hidden flex-col p-8 xl:p-10 text-white">
      <div className="relative z-10 bp-fade">
        <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-white/70">
          Synthite · Unified Weighbridge System
        </div>
        <h2 className="font-display text-[28px] xl:text-[34px] font-bold leading-tight mt-2">
          Every load, weighed &amp; tracked.
        </h2>
        <p className="text-body-sm text-white/75 mt-2 max-w-md">
          Gate entry, weighment, bay allocation and exit for heavy vehicles — in one secure terminal.
        </p>
      </div>

      {/* Truck centred in the remaining height */}
      <div className="relative z-10 w-full flex-1 flex items-center">
        <div className="w-full aspect-[980/300]" role="img" aria-label="Container truck driving">
          <TruckSide />
        </div>
      </div>
    </aside>
  );
}
