import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Demo fingerprint scanner, shared by the whole site (logins, Override / Manual Edit).
 *
 * `verifyFingerprint({ title, message })` opens a Face ID–style scanner:
 *  1. Scanning (SCAN_MS): a ring of ticks lights up around the fingerprint while its
 *     ridges are traced in blue, from the core outwards.
 *  2. Verified (VERIFIED_MS): the ring turns green, the fingerprint shrinks away and a
 *     checkmark draws in. Then the promise resolves.
 */
const SCAN_MS = 2000;
const VERIFIED_MS = 900;

const FingerprintContext = createContext(null);

export function FingerprintProvider({ children }) {
  const [request, setRequest] = useState(null); // { title, message, id }
  const [phase, setPhase] = useState('scanning'); // scanning | verified
  const resolverRef = useRef(null);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const verifyFingerprint = useCallback((opts = {}) => {
    clearTimers();
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setPhase('scanning');
      setRequest({
        id: Date.now(),
        title: opts.title || 'Fingerprint Verification',
        message: opts.message || 'Place your finger on the scanner',
      });
      timersRef.current.push(
        setTimeout(() => setPhase('verified'), SCAN_MS),
        setTimeout(() => {
          setRequest(null);
          const r = resolverRef.current;
          resolverRef.current = null;
          r?.(true);
        }, SCAN_MS + VERIFIED_MS)
      );
    });
  }, []);

  useEffect(() => clearTimers, []);

  return (
    <FingerprintContext.Provider value={{ verifyFingerprint }}>
      {children}
      {request && <FingerprintScanModal key={request.id} {...request} phase={phase} />}
    </FingerprintContext.Provider>
  );
}

export function useFingerprint() {
  const ctx = useContext(FingerprintContext);
  if (!ctx) throw new Error('useFingerprint must be used inside FingerprintProvider');
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Geometry (viewBox 0 0 120 120, centre 60,60)                        */
/* ------------------------------------------------------------------ */

const CX = 60;
const CY = 62;

// Fingerprint ridges: [radius, startDeg, endDeg] (0° = right, clockwise).
// Elliptical arcs (taller than wide) with gaps, drawn from the core outwards.
const RIDGES = [
  [4, 200, 470],
  [9, 215, 495],
  [14, 125, 405],
  [19, 140, 300],
  [19, 330, 420],
  [24, 130, 290],
  [24, 315, 410],
  [29, 150, 395],
  [34, 175, 365],
];

function pt(r, deg) {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * 1.18 * Math.sin(a)];
}

function arcPath([r, a0, a1]) {
  const [x0, y0] = pt(r, a0);
  const [x1, y1] = pt(r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${(r * 1.18).toFixed(2)} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

const RIDGE_PATHS = RIDGES.map(arcPath);

// Face ID–style ring of ticks.
const TICK_COUNT = 56;
const TICKS = Array.from({ length: TICK_COUNT }, (_, i) => {
  const a = ((i / TICK_COUNT) * 360 - 90) * (Math.PI / 180);
  const r1 = 51;
  const r2 = 57;
  return {
    x1: CX + r1 * Math.cos(a),
    y1: 60 + r1 * Math.sin(a),
    x2: CX + r2 * Math.cos(a),
    y2: 60 + r2 * Math.sin(a),
  };
});

const BLUE = '#2563EB';
const GREEN = '#16A34A';

function FingerprintScanModal({ title, phase }) {
  const verified = phase === 'verified';
  const drawMs = SCAN_MS * 0.6;
  const stagger = (SCAN_MS - drawMs) / RIDGE_PATHS.length;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-[230px] rounded-lg bg-white/95 dark:bg-[#0F172A]/95 px-6 pt-7 pb-6 flex flex-col items-center gap-4 animate-fp-card-in">
        <svg viewBox="0 0 120 120" className="w-40 h-40" aria-hidden="true">
          {/* Tick ring: lights up around the circle while scanning, then ripples green */}
          {TICKS.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              strokeWidth="2.2"
              strokeLinecap="round"
              className="stroke-[#E2E8F0] dark:stroke-[#1E293B]"
              style={
                verified
                  ? { stroke: BLUE, animation: 'fpFadeOut 200ms ease-out forwards' }
                  : {
                      animation: `fpTickOn 220ms ease-out ${(i / TICK_COUNT) * (SCAN_MS - 250)}ms forwards`,
                    }
              }
            />
          ))}

          {/* Verified: the tick ring becomes one solid green circle stroke */}
          {verified && (
            <circle
              cx={CX}
              cy={60}
              r={54}
              fill="none"
              stroke={GREEN}
              strokeWidth="3"
              strokeLinecap="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="1"
              transform={`rotate(-90 ${CX} 60)`}
              style={{ animation: 'fpDraw 420ms cubic-bezier(0.65, 0, 0.35, 1) forwards' }}
            />
          )}

          {/* Fingerprint: grey base + blue ridges traced from the core outwards */}
          <g
            style={{
              transformOrigin: `${CX}px ${CY}px`,
              animation: verified ? 'fpShrinkOut 320ms ease-in forwards' : undefined,
            }}
          >
            {RIDGE_PATHS.map((d, i) => (
              <path
                key={`base-${i}`}
                d={d}
                fill="none"
                strokeWidth="2.6"
                strokeLinecap="round"
                className="stroke-[#CBD5E1] dark:stroke-[#334155]"
              />
            ))}
            {RIDGE_PATHS.map((d, i) => (
              <path
                key={`trace-${i}`}
                d={d}
                fill="none"
                stroke={BLUE}
                strokeWidth="2.6"
                strokeLinecap="round"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset="1"
                style={{
                  animation: `fpDraw ${drawMs}ms cubic-bezier(0.65, 0, 0.35, 1) ${i * stagger}ms forwards`,
                }}
              />
            ))}
          </g>

          {/* Verified checkmark */}
          {verified && (
            <path
              d="M 42 61 L 54 73 L 79 47"
              fill="none"
              stroke={GREEN}
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset="1"
              style={{ animation: 'fpDraw 380ms cubic-bezier(0.65, 0, 0.35, 1) 220ms forwards' }}
            />
          )}
        </svg>

        <div
          className={`text-[13px] font-semibold tracking-wide transition-colors duration-300 ${
            verified ? 'text-[#16A34A]' : 'text-ink-secondary'
          }`}
        >
          {verified ? 'Verified' : 'Scanning...'}
        </div>
      </div>
    </div>,
    document.body
  );
}
