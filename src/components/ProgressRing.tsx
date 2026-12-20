import { useEffect, useId, useRef, useState } from 'react';

interface ProgressRingProps {
  consumedG: number;
  targetG: number;
  size?: number;
  strokeWidth?: number;
}

/** วงแหวนความคืบหน้าโปรตีนประจำวัน (Inline SVG คมชัด เบา และเข้าถึงได้ด้วย Screen Reader) */
export function ProgressRing({
  consumedG,
  targetG,
  size = 196,
  strokeWidth = 16,
}: ProgressRingProps) {
  const gradId = useId();
  const safeTarget = Math.max(1, targetG);
  const ratio = Math.min(1, Math.max(0, consumedG / safeTarget));
  const percent = Math.round((consumedG / safeTarget) * 100);
  const remaining = Math.max(0, Math.round((safeTarget - consumedG) * 10) / 10);
  const surplus = Math.max(0, Math.round((consumedG - safeTarget) * 10) / 10);
  const isComplete = consumedG >= safeTarget;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  // แอนิเมชัน pulse เบาๆ 1 ครั้งเมื่อแตะ 100%
  const prevCompleteRef = useRef(isComplete);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    if (!prevCompleteRef.current && isComplete) {
      setPulse(true);
      const timer = window.setTimeout(() => setPulse(false), 550);
      prevCompleteRef.current = isComplete;
      return () => window.clearTimeout(timer);
    }
    prevCompleteRef.current = isComplete;
    return undefined;
  }, [isComplete]);

  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${pulse ? 'animate-ring-pulse' : ''}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.min(Math.round(safeTarget), Math.max(0, Math.round(consumedG)))}
      aria-valuemin={0}
      aria-valuemax={Math.round(safeTarget)}
      aria-valuetext={`${Math.round(consumedG)} จากเป้าหมาย ${Math.round(safeTarget)} กรัม (${percent}%)`}
      aria-label={`โปรตีนที่บันทึกวันนี้ ${Math.round(consumedG)} จากเป้าหมาย ${Math.round(safeTarget)} กรัม (${percent}%)`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop
              offset="0%"
              stopColor={isComplete ? 'var(--success)' : 'var(--accent-grad-from)'}
            />
            <stop
              offset="100%"
              stopColor={isComplete ? 'var(--success)' : 'var(--coral)'}
            />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--neutral-bar)"
          strokeWidth={strokeWidth}
          opacity={0.55}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-5 text-center">
        <div
          className="text-4xl font-bold leading-none tabular-nums"
          style={{ color: isComplete ? 'var(--success)' : 'var(--text-primary)' }}
        >
          {Math.round(consumedG)}
        </div>
        <div className="mt-1 text-sm font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
          / {Math.round(safeTarget)} ก.
        </div>
        <div
          className="mt-2 rounded-full px-3 py-1 text-xs font-semibold tabular-nums"
          style={{
            backgroundColor: isComplete ? 'var(--success-soft)' : 'var(--accent-soft)',
            color: isComplete ? 'var(--success)' : 'var(--accent-text)',
          }}
        >
          {isComplete
            ? surplus > 0
              ? `ครบเป้า! (+${Math.round(surplus)} ก.)`
              : 'ครบเป้าพอดี!'
            : `เหลือ ${Math.round(remaining)} ก.`}
        </div>
        <div className="mt-1 text-[11px] font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {percent}%
        </div>
      </div>
    </div>
  );
}
