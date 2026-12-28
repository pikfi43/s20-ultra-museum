import type { GroupId } from '@/device/registry';

export interface BuildPiece { id: GroupId; en: string; ru: string; needs: GroupId[]; whyEn: string; whyRu: string }

/** Assembly order with the real reason for each dependency. */
export const PIECES: readonly BuildPiece[] = [
  { id: 'display', en: 'Display module', ru: 'Дисплейный модуль', needs: [], whyEn: '', whyRu: '' },
  { id: 'batt', en: 'Battery', ru: 'Аккумулятор', needs: [], whyEn: '', whyRu: '' },
  { id: 'main', en: 'Main board stack', ru: 'Стопка основных плат', needs: [], whyEn: '', whyRu: '' },
  { id: 'sub', en: 'USB board, earpiece and motor', ru: 'Плата USB, динамик и вибромотор', needs: [], whyEn: '', whyRu: '' },
  { id: 'cam', en: 'Camera modules', ru: 'Модули камер', needs: ['main'], whyEn: 'The camera cables plug into the main board, so the board goes in first.', whyRu: 'Шлейфы камер подключаются к основной плате, поэтому сначала ставится плата.' },
  { id: 'flex', en: 'Flex cables', ru: 'Шлейфы', needs: ['batt', 'main', 'sub'], whyEn: 'The flexes cross the battery and join both boards. All three have to be in place.', whyRu: 'Шлейфы лежат поверх аккумулятора и соединяют две платы. Все три должны стоять на месте.' },
  { id: 'ant', en: 'Antenna carrier and speaker', ru: 'Антенный блок и динамик', needs: ['flex', 'cam'], whyEn: 'These covers press the flex connectors down, so the flexes come first.', whyRu: 'Эти крышки прижимают разъёмы шлейфов, поэтому сначала подключаются шлейфы.' },
  { id: 'coil', en: 'Charging coil', ru: 'Катушка зарядки', needs: ['flex', 'ant'], whyEn: 'The coil sheet lies over the flexes and the edge of the antenna carrier.', whyRu: 'Лист с катушкой ложится поверх шлейфов и края антенного блока.' },
  { id: 'screws', en: 'Screws', ru: 'Винты', needs: ['ant', 'sub', 'main', 'cam'], whyEn: 'There is nothing for the screws to hold yet.', whyRu: 'Винтам пока нечего держать.' },
  { id: 'back', en: 'Rear glass', ru: 'Заднее стекло', needs: ['screws', 'coil', 'ant', 'batt'], whyEn: 'The rear glass closes the phone, so it goes on last.', whyRu: 'Заднее стекло закрывает телефон, поэтому ставится последним.' },
];
export const pieceById = (id: GroupId): BuildPiece => PIECES.find((p) => p.id === id)!;

/** How far from its seat a piece may be dropped, in mm. */
export const TOLERANCE = 9;
export type Verdict = { ok: true } | { ok: false; reason: 'order' | 'place'; missing: GroupId[] };
export function judge(id: GroupId, installed: readonly string[], dx: number, dy: number): Verdict {
  const missing = pieceById(id).needs.filter((n) => !installed.includes(n));
  if (missing.length) return { ok: false, reason: 'order', missing };
  if (Math.hypot(dx, dy) > TOLERANCE) return { ok: false, reason: 'place', missing: [] };
  return { ok: true };
}
