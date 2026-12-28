import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { resetLive } from '@/animations/live';
import { Chrome } from '@/components/Chrome';
import { Loader } from '@/components/Loader';
import { Panels } from '@/components/Panels';
import { loadStep } from './loading';
import { useApp } from './store';

const Experience = lazy(() => import('@/scenes/Experience').then((m) => { loadStep(0.35); return { default: m.Experience }; }));

// Every room starts from a closed phone; its panel then sets its own goals.
useApp.subscribe((s, p) => { if (s.section !== p.section) resetLive(); });

export function App() {
  const [ready, setReady] = useState(false);
  const onShell = useCallback(() => setReady(true), []);
  const section = useApp((s) => s.section);
  const lang = useApp((s) => s.lang);
  const hidden = useApp((s) => s.uiHidden);
  useEffect(() => { document.documentElement.lang = lang; document.title = lang === 'ru' ? 'Galaxy S20 Ultra: музей одного телефона' : 'Galaxy S20 Ultra: The Ultra Experience'; }, [lang]);
  useEffect(() => { document.documentElement.dataset.section = section; }, [section]);
  return (
    <>
      <Suspense fallback={null}><Experience onShell={onShell} /></Suspense>
      <Loader done={ready} />
      <div className={`ui${ready ? ' ui-in' : ''}${hidden ? ' ui-off' : ''}`}>
        <Chrome />
        <Panels ready={ready} />
      </div>
    </>
  );
}
