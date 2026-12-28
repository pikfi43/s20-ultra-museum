import { useEffect, useState } from 'react';
import { useLoading } from '@/app/loading';
import { useL } from '@/data/i18n';

/** Outline of the phone drawn at the pace of loading. Fades once the first model is on screen. */
export function Loader({ done }: { done: boolean }) {
  const L = useL();
  const part = useLoading((s) => s.part);
  const [gone, setGone] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 1100);
    return () => clearTimeout(t);
  }, [done]);
  if (gone) return null;
  return (
    <div className={`loader${done ? ' loader-out' : ''}`} role="status">
      <svg viewBox="0 0 90 180" aria-hidden="true"><rect x="7" y="6.5" width="76" height="166.9" rx="9.4" pathLength="1" /><rect x="13.6" y="13" width="33.2" height="47.1" rx="6.8" pathLength="1" /></svg>
      <p>{slow && !done ? L('Still loading. If nothing appears, check that hardware acceleration is on in your browser.', 'Загрузка продолжается. Если ничего не появится, проверьте, включено ли аппаратное ускорение в браузере.') : L('Loading the model', 'Загружаем модель')}</p>
      <div className="loader-bar" aria-hidden="true"><i style={{ scale: `${done ? 1 : part} 1` }} /></div>
    </div>
  );
}
