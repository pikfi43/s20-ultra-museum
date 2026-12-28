import type { AppState } from '@/app/store';
import type { Look } from './materials';
import { familyOf, type Part } from './registry';

const has = (list: readonly string[], id: string): boolean => list.includes(id);
export const TOPIC_PARTS: Record<AppState['topic'], readonly string[]> = {
  chip: ['exynos-990', 'lpddr5-pop', 'soc-solder-balls', 'ufs-storage', 'modem-5123', 'main-board', 'main-passives-front', 's2bb246', 'sm5800-main', 'max77705', 'pca9468', 'cs35l40-main', 'main-connectors'],
  cooling: ['exynos-990', 'lpddr5-pop', 'main-board', 'battery-cell', 'midframe-plate', 'vapor-chamber', 'frame-rail', 'battery-well', 'modem-5123', 'ufs-storage', 'rf-board', 'connector-board', 'sub-board', 'display-copper'],
  battery: ['battery-cell', 'battery-pcm', 'battery-connector', 'wireless-coil', 'main-flex', 'sub-board', 'sub-connectors', 'usb-c-shell', 'usb-c-tongue', 'usb-c-contacts', 'pca9468', 'max77705', 's2miw04', 'main-board', 'rf-board', 'rf-connectors'],
  audio: ['speaker-enclosure', 'speaker-driver', 'speaker-membrane', 'speaker-voice-coil', 'speaker-magnet', 'earpiece', 'haptic-housing', 'haptic-coil', 'haptic-mass', 'mic-top', 'mic-bottom', 'cs35l40-main', 'cs35l40-rf', 'haptic-cs40l25', 'speaker-mesh'],
  radio: ['antenna-carrier', 'antenna-top', 'antenna-bottom', 'speaker-enclosure', 'antenna-breaks', 'nfc-mst-coil', 'wireless-coil', 'antenna-flex', 'main-board', 'rf-board', 'wifi-bt', 'modem-5123', 'rf-5510', 'gnss-bcm47755', 'nfc-sen4xs2', 'fem-qm78078', 'afem-9130', 'sub-board'],
};
export interface Radio { id: string; en: string; ru: string; band: string; parts: readonly string[]; hz: number; en2: string; ru2: string }
export const RADIOS: readonly Radio[] = [
  { id: '5g', en: '5G and LTE', ru: '5G и LTE', band: '0.6 to 3.8 GHz', parts: ['antenna-bottom', 'antenna-top', 'modem-5123', 'rf-5510', 'afem-9130'], hz: 1.6, en2: 'The modem and radio transceiver feed several antennas at once. This version works below 6 GHz only.', ru2: 'Модем и трансивер питают сразу несколько антенн. Эта версия работает только на частотах ниже 6 ГГц.' },
  { id: 'wifi', en: 'Wi-Fi 6', ru: 'Wi-Fi 6', band: '2.4 and 5 GHz', parts: ['antenna-top', 'wifi-bt'], hz: 2.6, en2: 'A shielded module sits next to the upper antennas, which keeps the signal path short.', ru2: 'Экранированный модуль стоит рядом с верхними антеннами, поэтому путь сигнала короткий.' },
  { id: 'bt', en: 'Bluetooth 5.0', ru: 'Bluetooth 5.0', band: '2.4 GHz', parts: ['antenna-top', 'wifi-bt'], hz: 2.1, en2: 'Shares its module with Wi-Fi and hops between narrow channels.', ru2: 'Делит модуль с Wi-Fi и прыгает между узкими каналами.' },
  { id: 'gps', en: 'Satellite positioning', ru: 'Спутниковая навигация', band: '1.2 and 1.6 GHz', parts: ['antenna-top', 'gnss-bcm47755'], hz: 1.1, en2: 'Receives only. Two frequencies let the chip reject signals that bounced off buildings.', ru2: 'Только приём. Две частоты помогают отсеять сигнал, отражённый от зданий.' },
  { id: 'nfc', en: 'NFC', ru: 'NFC', band: '13.56 MHz', parts: ['nfc-mst-coil', 'nfc-sen4xs2'], hz: 0.7, en2: 'A magnetic field, not a radio wave in the usual sense. It fades within a few centimetres, which suits payments.', ru2: 'Это магнитное поле, а не привычная радиоволна. Оно гаснет за несколько сантиметров, что удобно для оплаты.' },
  { id: 'qi', en: 'Wireless charging', ru: 'Беспроводная зарядка', band: '0.1 to 0.2 MHz', parts: ['wireless-coil', 's2miw04'], hz: 0.45, en2: 'A pad drives an alternating field through the glass. The coil turns it back into current.', ru2: 'Площадка создаёт переменное поле сквозь стекло, а катушка снова превращает его в ток.' },
];

/** Parts you can see without opening the phone. Everything else is skipped while it is closed. */
const VISIBLE_CLOSED = new Set(['flash-led', 'tof-emitter', 'usb-c-shell', 'usb-c-tongue', 'usb-c-contacts']);
const seenClosed = (p: Part): boolean => p.group === 'back' || p.group === 'frame' || p.group === 'display' || p.bundle === 'optics' || VISIBLE_CLOSED.has(p.part_id);

/** Which look a part gets. Pure, so it can be tested without WebGL. */
export function lookFor(p: Part, s: AppState, closed: boolean): Look {
  const id = p.part_id;
  if (has(s.hidden, id)) return 'hide';
  const accent = (l: Look): Look => (s.selected === id ? 'hot' : s.hovered === id && l === 'normal' ? 'hover' : l);
  switch (s.section) {
    case 'device':
      if (s.view === 'xray') return 'xray';
      if (s.view === 'cut') return 'cut';
      if (s.view === 'glass') return p.group === 'back' || p.group === 'display' || (p.group === 'frame' && p.bundle === 'shell' && !has(['vapor-chamber', 'sim-tray', 'side-key-flex'], id)) || p.group === 'coil' ? (p.group === 'display' && id !== 'display-glass' ? 'hide' : s.selected === id ? 'hot' : 'ghost') : accent('normal');
      return closed && !seenClosed(p) ? 'hide' : accent('normal');
    case 'disassemble':
      if (s.isolated && s.selected) return s.selected === id ? 'normal' : 'hide';
      return closed && !seenClosed(p) ? 'hide' : accent('normal');
    case 'camera': {
      const fam = id === 'tof-emitter' ? 'tof' : familyOf(p);
      if (s.camCompare) return fam && fam !== 'front' && id !== 'tof-emitter' ? 'normal' : 'hide';
      if (fam === s.camModule) return id === 'tof-emitter' ? 'normal' : accent('normal');
      return 'hide';
    }
    case 'display':
      return p.group === 'display' || id === 'display-flex' || id === 'display-driver-flex' ? accent('normal') : id === 'frame-rail' ? 'ghost' : 'hide';
    case 'engineering': {
      const inTopic = has(TOPIC_PARTS[s.topic], id);
      if (s.topic === 'cooling') return inTopic ? 'heat' : 'hide';
      if (s.topic === 'radio' && inTopic) return RADIOS.find((r) => r.id === s.radio)!.parts.includes(id) ? 'hot' : has(['main-board', 'rf-board', 'sub-board'], id) ? 'normal' : 'ghost';
      if (inTopic) return accent('normal');
      return id === 'frame-rail' && s.topic !== 'chip' ? 'ghost' : 'hide';
    }
    case 'build':
      if (p.group === 'frame') return 'normal';
      return has(s.installed, p.group) || s.carrying === p.group ? 'normal' : 'hide';
    default:
      return closed && !seenClosed(p) ? 'hide' : 'normal';
  }
}
