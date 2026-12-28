import { useApp } from '@/app/store';
import registryRu from './registry.ru.json';

const dict = registryRu as Record<string, string>;

/** Inline pair for interface copy: L('Assemble', 'Собрать'). */
export function useL(): (en: string, ru: string) => string {
  const lang = useApp((s) => s.lang);
  return (en, ru) => (lang === 'ru' ? ru : en);
}

/** Registry copy is authored in English and looked up in registry.ru.json. */
export function translate(en: string, lang: 'en' | 'ru'): string {
  if (lang === 'en' || !en) return en;
  const hit = dict[en];
  if (hit) return hit;
  const screw = /^Phillips screw (\d+)$/.exec(en);
  return screw ? `Винт Phillips ${screw[1]}` : en;
}
const UNITS: Record<string, string> = { mm: 'мм', 'µm': 'мкм', g: 'г', W: 'Вт', Wh: 'Вт·ч', V: 'В', mAh: 'мА·ч', GB: 'ГБ', MP: 'МП', Hz: 'Гц', MHz: 'МГц', GHz: 'ГГц', nm: 'нм', in: 'дюйма', 'Mb/s': 'Мбит/с' };
const UNIT = new RegExp(`(\\d) (${Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|')})(?![\\w/])`, 'g');
const WORDS: readonly (readonly [RegExp, string])[] = [[/\bup to\b/g, 'до'], [/(\d) to (?=\d)/g, '$1 до '], [/\band\b/g, 'и'], [/ (combined|3×3)/g, ' после объединения'], [/\bhybrid\b/g, 'гибридный'], [/\bdigital\b/g, 'цифровой'], [/\bAluminium\b/g, 'Алюминий'], [/\bsub-6\b/g, 'ниже 6']];
/** Localise a value: units, linking words and the decimal comma, but not versions such as USB 3.2 or a bare 5.0. */
export function localValue(v: string, lang: 'en' | 'ru'): string {
  if (lang === 'en') return v;
  let s = v.replace(UNIT, (_, n: string, u: string) => `${n} ${UNITS[u]}`);
  for (const [re, to] of WORDS) s = s.replace(re, to);
  return /^5\.0$|^802\./.test(s) ? s : s.replace(/(USB|UFS|Bluetooth) \d\.\d|(\d)\.(\d)/g, (all, version: string | undefined, a: string, b: string) => (version ? all : `${a},${b}`));
}
export function useV(): (v: string) => string {
  const lang = useApp((s) => s.lang);
  return (v) => localValue(v, lang);
}
export function useT(): (en: string) => string {
  const lang = useApp((s) => s.lang);
  return (en) => translate(en, lang);
}
