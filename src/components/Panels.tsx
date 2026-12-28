import { lazy, Suspense, useDeferredValue, useEffect, useRef } from 'react';
import { resetLive } from '@/animations/live';
import { useApp, type SectionId } from '@/app/store';

type Load = () => Promise<{ default: () => React.JSX.Element }>;
const LOAD: Record<SectionId, Load> = {
  overview: () => import('./rooms/Overview'), device: () => import('./rooms/Device'), disassemble: () => import('@/exploded-view/DisassembleRoom'), camera: () => import('@/engineering/CameraRoom'),
  zoom: () => import('./rooms/Zoom'), display: () => import('@/engineering/DisplayRoom'), engineering: () => import('@/engineering/EngineeringRoom'), build: () => import('@/exploded-view/BuildRoom'),
  studio: () => import('./rooms/Studio'), timeline: () => import('./rooms/Timeline'), arena: () => import('./rooms/Arena'),
};
const ROOMS = Object.fromEntries(Object.entries(LOAD).map(([k, f]) => [k, lazy(f)])) as Record<SectionId, React.LazyExoticComponent<() => React.JSX.Element>>;

/** Runs after the old panel has let go of its timers and before the new one sets its goals, so nothing leaks from room to room. */
function CleanStart(): null {
  useEffect(() => { resetLive(); }, []);
  return null;
}

/** The previous room's panel stays until the next one is ready, so the interface never blinks out. */
export function Panels({ ready }: { ready: boolean }) {
  const section = useApp((s) => s.section);
  const shown = useDeferredValue(section);
  const Room = ROOMS[shown];
  // The panels are small: fetch them all as soon as the phone is on screen.
  useEffect(() => { if (ready) for (const f of Object.values(LOAD)) f().catch(() => undefined); }, [ready]);
  // A panel taller than the window fades at the bottom until it has been scrolled to the end.
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = main.current;
    if (!root) return;
    const mark = (): void => root.querySelectorAll<HTMLElement>('.bench, .arena').forEach((e) => { e.toggleAttribute('data-more', e.scrollHeight - e.clientHeight - e.scrollTop > 6); });
    let f = 0;
    const later = (): void => { cancelAnimationFrame(f); f = requestAnimationFrame(mark); };
    const seen = new MutationObserver(later);
    seen.observe(root, { childList: true, subtree: true });
    root.addEventListener('scroll', later, { capture: true, passive: true });
    window.addEventListener('resize', later);
    later();
    return () => { cancelAnimationFrame(f); seen.disconnect(); root.removeEventListener('scroll', later, { capture: true }); window.removeEventListener('resize', later); };
  });
  return <Suspense fallback={null}><main ref={main} key={shown} inert={shown !== section} className={`room room-${shown}`}><CleanStart /><Room /></main></Suspense>;
}
