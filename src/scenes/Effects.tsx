import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useApp } from '@/app/store';

export function Effects() {
  const quality = useApp((s) => s.quality);
  const dof = useApp((s) => s.dof && s.section === 'studio');
  const xray = useApp((s) => s.section === 'device' && s.view === 'xray');
  const target = useMemo(() => new THREE.Vector3(0, 0, 0.5), []);
  if (quality === 'performance' && !dof) return null;
  const ultra = quality === 'ultra';
  return (
    <EffectComposer multisampling={4} key={`${quality}${dof}${xray}`}>
      {[
        ultra && !xray ? <N8AO key="ao" aoRadius={0.6} intensity={1.6} distanceFalloff={0.6} halfRes /> : null,
        dof ? <DepthOfField key="dof" target={target} focalLength={0.035} bokehScale={6} /> : null,
        xray ? null : <Bloom key="bloom" mipmapBlur intensity={0.32} luminanceThreshold={1.05} luminanceSmoothing={0.3} />,
        <ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />,
        <Vignette key="vig" offset={0.28} darkness={xray ? 0.15 : 0.42} />,
        <SMAA key="aa" />,
      ].filter((e): e is React.JSX.Element => e !== null)}
    </EffectComposer>
  );
}
