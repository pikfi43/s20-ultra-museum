import { TOUCH } from '@/app/input';
/** Path of the Infinite Zoom: from the whole phone down to one pixel of the 108 MP sensor. Distances in cm. */
export const SENSOR = { x: -2.36, y: 5.5, z: -0.1412 } as const;
const FAR = 46;
const NEAR = 0.00055;
const smooth = (a: number, b: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export function zoomPose(t: number): { x: number; y: number; z: number; dist: number; lean: number } {
  const dist = FAR * Math.pow(NEAR / FAR, t); // constant speed in magnification, so every stage takes equal time
  const aim = smooth(0, 0.2, t);
  const sink = smooth(0.05, 0.32, t);
  return { x: SENSOR.x * aim, y: SENSOR.y * aim, z: 0.6 + (SENSOR.z - 0.6) * sink, dist, lean: 0.42 * (1 - smooth(0.04, 0.24, t)) };
}

export interface ZoomStage { t: number; en: string; ru: string; bodyEn: string; bodyRu: string }
export const ZOOM_STAGES: readonly ZoomStage[] = [
  { t: 0, en: 'The phone', ru: 'Телефон', bodyEn: `166.9 mm from top to bottom. ${TOUCH ? 'Swipe up' : 'Scroll'} to fall into the main camera.`, bodyRu: `166,9 мм от края до края. ${TOUCH ? 'Проведите вверх' : 'Прокрутите'}, чтобы нырнуть в основную камеру.` },
  { t: 0.12, en: 'The camera island', ru: 'Блок камер', bodyEn: 'Four openings and one rectangular window. We are heading for the largest round one.', bodyRu: 'Четыре отверстия и одно прямоугольное окно. Нам в самое крупное круглое.' },
  { t: 0.25, en: 'The lens', ru: 'Объектив', bodyEn: 'An f/1.8 opening. The colour on the glass comes from coatings that cut reflections.', bodyRu: 'Светосила f/1,8. Цвет на стекле дают покрытия, которые гасят отражения.' },
  { t: 0.36, en: 'Between the elements', ru: 'Между линзами', bodyEn: 'You are inside the barrel. Each element fixes an error left by the previous one. Their number here is schematic.', bodyRu: 'Вы внутри оправы. Каждая линза исправляет ошибку предыдущей. Их число здесь условное.' },
  { t: 0.47, en: 'The sensor', ru: 'Сенсор', bodyEn: 'ISOCELL Bright HM1. 1/1.33 inch across, holding 108 million pixels.', bodyRu: 'ISOCELL Bright HM1. Формат 1/1,33 дюйма и 108 миллионов пикселей.' },
  { t: 0.74, en: 'Nine become one', ru: 'Девять в одном', bodyEn: 'Colour filters cover blocks of 3 by 3 pixels. In normal photos each block acts as one 2.4 µm pixel.', bodyRu: 'Цветной фильтр накрывает блоки 3 на 3 пикселя. В обычном режиме блок работает как один пиксель 2,4 мкм.' },
  { t: 0.93, en: 'One pixel', ru: 'Один пиксель', bodyEn: '0.8 µm wide, close to the wavelength of red light. Under each microlens a photodiode counts photons.', bodyRu: 'Ширина 0,8 мкм, почти длина волны красного света. Под каждой микролинзой фотодиод считает фотоны.' },
];
export const stageAt = (t: number): number => ZOOM_STAGES.reduce((a, s, i) => (t >= s.t - 0.015 ? i : a), 0);

/** Width of the visible field, for the live scale readout. */
export const fieldWidthMm = (t: number, fovDeg: number, aspect: number): number => 2 * zoomPose(t).dist * Math.tan((fovDeg * Math.PI) / 360) * aspect * 10;
