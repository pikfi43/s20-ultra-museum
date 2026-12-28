import { create } from 'zustand';

export type SectionId = 'overview' | 'device' | 'disassemble' | 'camera' | 'zoom' | 'display' | 'engineering' | 'build' | 'studio' | 'timeline' | 'arena';
export type Quality = 'performance' | 'balanced' | 'ultra';
export type Lang = 'en' | 'ru';
export type Finish = 'gray' | 'black' | 'white';
export type ViewMode = 'solid' | 'glass' | 'xray' | 'cut';
export type CamModule = 'wide' | 'tele' | 'uw' | 'tof';
export type EngTopic = 'chip' | 'cooling' | 'battery' | 'audio' | 'radio';
export type CutAxis = 'x' | 'y' | 'z';
export type StudioId = 'black' | 'white' | 'blue' | 'macro' | 'float';
export type ScreenMode = 'off' | 'home' | 'boot' | 'colour';

export interface AppState {
  section: SectionId;
  quality: Quality;
  lang: Lang;
  sound: boolean;
  finish: Finish;
  screen: ScreenMode;
  selected: string | null;
  hovered: string | null;
  isolated: boolean;
  hidden: string[];
  view: ViewMode;
  cutAxis: CutAxis;
  camModule: CamModule;
  camCompare: boolean;
  camRays: boolean;
  topic: EngTopic;
  radio: string;
  studio: StudioId;
  dof: boolean;
  installed: string[];
  carrying: string | null;
  uiHidden: boolean;
  go: (s: SectionId) => void;
  set: (p: Partial<AppState>) => void;
  select: (id: string | null) => void;
  toggleHidden: (id: string) => void;
}

const stored = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
};

export const SECTIONS: readonly SectionId[] = ['overview', 'device', 'disassemble', 'camera', 'zoom', 'display', 'engineering', 'build', 'studio', 'timeline', 'arena'];
const fromHash = (): SectionId => {
  const h = (typeof location === 'undefined' ? '' : location.hash.slice(1)) as SectionId;
  return SECTIONS.includes(h) ? h : 'overview';
};
const browserLang: Lang = typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ru') ? 'ru' : 'en';

export const useApp = create<AppState>((set) => ({
  section: fromHash(),
  quality: stored('s20u.quality', ['performance', 'balanced', 'ultra'] as const, 'balanced'),
  lang: stored('s20u.lang', ['en', 'ru'] as const, browserLang),
  sound: false,
  finish: 'gray',
  screen: 'home',
  selected: null,
  hovered: null,
  isolated: false,
  hidden: [],
  view: 'solid',
  cutAxis: 'x',
  camModule: 'tele',
  camCompare: false,
  camRays: true,
  topic: 'chip',
  radio: '5g',
  studio: 'black',
  dof: false,
  installed: [],
  carrying: null,
  uiHidden: false,
  go: (section) => {
    if (typeof location !== 'undefined' && location.hash.slice(1) !== section) history.pushState(null, '', `#${section}`);
    set({ section, selected: null, hovered: null, isolated: false, hidden: [], view: 'solid', camCompare: false, carrying: null, installed: [], uiHidden: false, dof: false, screen: 'home' });
  },
  set: (p) => set(p),
  select: (selected) => set((s) => ({ selected, isolated: selected ? s.isolated : false })),
  toggleHidden: (id) => set((s) => ({ hidden: s.hidden.includes(id) ? s.hidden.filter((h) => h !== id) : [...s.hidden, id], selected: s.selected === id ? null : s.selected, isolated: false })),
}));

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => useApp.getState().go(fromHash()));
  useApp.subscribe((s, p) => {
    try {
      if (s.quality !== p.quality) localStorage.setItem('s20u.quality', s.quality);
      if (s.lang !== p.lang) localStorage.setItem('s20u.lang', s.lang);
    } catch { /* private mode: preferences last for this visit only */ }
  });
}
