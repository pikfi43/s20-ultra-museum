import type { SectionId } from './store';
export const SECTION_META: Record<SectionId, { en: string; ru: string }> = {
  overview: { en: 'Overview', ru: 'Обзор' }, device: { en: 'The device', ru: 'Устройство' }, disassemble: { en: 'Disassemble', ru: 'Разборка' }, camera: { en: 'Camera lab', ru: 'Лаборатория камер' },
  zoom: { en: 'Infinite zoom', ru: 'Бесконечный зум' }, display: { en: 'Display lab', ru: 'Лаборатория дисплея' }, engineering: { en: 'Engineering lab', ru: 'Инженерная лаборатория' }, build: { en: 'Build your own', ru: 'Соберите сами' },
  studio: { en: 'Photo studio', ru: 'Фотостудия' }, timeline: { en: 'Timeline', ru: 'Хронология' }, arena: { en: 'Comparison', ru: 'Сравнение' },
};
