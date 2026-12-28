import { useApp } from '@/app/store';
import { useL } from '@/data/i18n';
import { Button } from '../ui';

export default function Overview() {
  const L = useL();
  const go = useApp((s) => s.go);
  return (
    <div className="hero">
      <h1><span>SAMSUNG</span><span>GALAXY S20 ULTRA</span></h1>
      <div className="hero-side">
        <p className="hero-title">{L('THE ULTRA EXPERIENCE', 'Ultra как на ладони')}</p>
        <p>{L('A closer look at the technology that defined a generation.', 'Технологии, которые определили поколение, вблизи и изнутри.')}</p>
        <div className="line">
          <Button primary onClick={() => go('device')}>{L('EXPLORE DEVICE', 'Рассмотреть телефон')}</Button>
          <Button onClick={() => go('disassemble')}>{L('DISASSEMBLE', 'Разобрать')}</Button>
          <Button onClick={() => go('engineering')}>{L('ENGINEERING LAB', 'Инженерная лаборатория')}</Button>
        </div>
      </div>
    </div>
  );
}
