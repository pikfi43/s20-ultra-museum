import { useId, useRef, type PointerEvent, type ReactNode } from 'react';
import { sfx } from '@/audio/sound';
import { useV } from '@/data/i18n';

export function Button({ children, onClick, primary, active, disabled, small, label }: { children: ReactNode; onClick: () => void; primary?: boolean; active?: boolean; disabled?: boolean; small?: boolean; label?: string }) {
  return (
    <button type="button" className={`key${primary ? ' key-main' : ''}${small ? ' key-small' : ''}`} aria-pressed={active} aria-label={label} disabled={disabled} onClick={() => { sfx.tick(); onClick(); }}>
      {children}
    </button>
  );
}

export function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="choice" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} onClick={() => { sfx.tick(); onChange(o.id); }}>{o.label}</button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="toggle" onClick={() => { sfx.tick(); onChange(!on); }}>
      <span className="toggle-track"><i /></span><span>{children}</span>
    </button>
  );
}

interface CaliperProps { label: string; value: number; min: number; max: number; step?: number; unit?: string; format?: (v: number) => string; onChange: (v: number) => void; marks?: readonly number[]; onGrab?: () => void }
/** The one control of this interface: a caliper scale. The jaw is the handle and the reading sits on it. */
export function Caliper({ label, value, min, max, step = (max - min) / 200, unit = '', format, onChange, marks, onGrab }: CaliperProps) {
  const id = useId();
  const V = useV();
  const track = useRef<HTMLDivElement>(null);
  const pct = ((value - min) / (max - min)) * 100;
  const snap = (v: number): number => Math.min(max, Math.max(min, Math.round((v - min) / step) * step + min));
  const at = (e: PointerEvent): void => {
    const r = track.current!.getBoundingClientRect();
    onChange(snap(min + ((e.clientX - r.left) / r.width) * (max - min)));
  };
  const text = V(format ? format(value) : `${Math.round(value * 10) / 10}${unit ? `${unit === '%' ? '' : ' '}${unit}` : ''}`);
  return (
    <div className="caliper">
      <div className="caliper-head"><span id={id}>{label}</span><output>{text}</output></div>
      <div
        ref={track} className="caliper-track" role="slider" tabIndex={0} aria-labelledby={id} aria-valuemin={min} aria-valuemax={max} aria-valuenow={Math.round(value * 100) / 100} aria-valuetext={text}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onGrab?.(); at(e); }}
        onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e); }}
        onKeyDown={(e) => {
          const big = (max - min) / 10;
          const d = { ArrowRight: step * 2, ArrowUp: step * 2, ArrowLeft: -step * 2, ArrowDown: -step * 2, PageUp: big, PageDown: -big }[e.key];
          const v = d !== undefined ? value + d : e.key === 'Home' ? min : e.key === 'End' ? max : null;
          if (v === null) return;
          e.preventDefault();
          onGrab?.();
          onChange(snap(v));
        }}
      >
        <span className="caliper-ticks" />
        {marks?.map((m) => <span key={m} className="caliper-mark" style={{ left: `${((m - min) / (max - min)) * 100}%` }} />)}
        <span className="caliper-jaw" style={{ left: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Rows({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
  const V = useV();
  return <dl className="rows">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === 'string' ? V(v) : v}</dd></div>)}</dl>;
}
export function Note({ children }: { children: ReactNode }) {
  return <p className="note">{children}</p>;
}
