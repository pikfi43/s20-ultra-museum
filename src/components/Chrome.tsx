import { useEffect, useRef, useState } from 'react';
import { SECTION_META } from '@/app/sections';
import { SECTIONS, useApp, type Quality } from '@/app/store';
import { sfx } from '@/audio/sound';
import { useL } from '@/data/i18n';
import { panelBeside } from '@/app/input';
import { Choice } from './ui';

/** Navigation drawn as a height gauge: rooms are stops along the phone's 166.9 mm. */
function Gauge() {
  const L = useL();
  const section = useApp((s) => s.section);
  const go = useApp((s) => s.go);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (panelBeside(innerWidth, innerHeight) && innerHeight > 500) return; // the upright gauge shows every room, only the phone's strip scrolls
    const ol = list.current;
    const a = ol?.querySelector<HTMLElement>('[aria-current]');
    if (ol && a) ol.scrollTo({ left: a.offsetLeft - ol.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
  }, [section]);
  return (
    <nav className="gauge" aria-label={L('Rooms', 'Залы')}>
      <ol ref={list}>
        {SECTIONS.map((id) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === section ? 'page' : undefined} onClick={(e) => { e.preventDefault(); sfx.whoosh(); go(id); }}>
              <span>{L(SECTION_META[id].en, SECTION_META[id].ru)}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Settings() {
  const L = useL();
  const s = useApp();
  const [open, setOpen] = useState(false);
  const [fps, setFps] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { setOpen(false); }, [s.section]);
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setFps((window as unknown as { __stats?: { fps: number } }).__stats?.fps ?? 0), 500);
    const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOpen(false); };
    const away = (e: PointerEvent): void => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', esc);
    window.addEventListener('pointerdown', away);
    return () => { clearInterval(t); window.removeEventListener('keydown', esc); window.removeEventListener('pointerdown', away); };
  }, [open]);
  return (
    <div className="settings" ref={box}>
      <button type="button" className="text-key" aria-pressed={s.sound} onClick={() => { s.set({ sound: !s.sound }); setTimeout(() => sfx.latch(), 30); }}>{s.sound ? L('Sound on', 'Звук включён') : L('Sound off', 'Звук выключен')}</button>
      <button type="button" className="text-key" onClick={() => s.set({ lang: s.lang === 'en' ? 'ru' : 'en' })}>{s.lang === 'en' ? 'Русский' : 'English'}</button>
      <button type="button" className="text-key" aria-expanded={open} onClick={() => setOpen(!open)}>{L('Quality', 'Качество')}</button>
      {open && (
        <div className="popover">
          <Choice<Quality> label={L('Quality', 'Качество')} value={s.quality} onChange={(quality) => s.set({ quality })}
            options={[{ id: 'performance', label: L('Performance', 'Скорость') }, { id: 'balanced', label: L('Balanced', 'Баланс') }, { id: 'ultra', label: L('Ultra', 'Ультра') }]} />
          <p>{fps ? L(`${fps} frames per second right now`, `Сейчас ${fps} кадров в секунду`) : L('Measuring frame rate', 'Измеряем частоту кадров')}</p>
        </div>
      )}
    </div>
  );
}

export function Chrome() {
  const go = useApp((s) => s.go);
  return (
    <header className="chrome">
      <a href="#overview" className="mark" onClick={(e) => { e.preventDefault(); go('overview'); }}>Galaxy S20 Ultra</a>
      <Settings />
      <Gauge />
    </header>
  );
}
