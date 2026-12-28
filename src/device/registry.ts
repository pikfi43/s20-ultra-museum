import raw from '@/data/PART_REGISTRY.json';

export type GeometryStatus = 'confirmed' | 'approximated' | 'schematic';
export type GroupId = 'back' | 'screws' | 'coil' | 'ant' | 'flex' | 'cam' | 'main' | 'sub' | 'batt' | 'frame' | 'display';
export type Bundle = 'shell' | 'internals' | 'optics';
export type Vec3 = readonly [number, number, number];

export interface Part {
  part_id: string;
  part_name: string;
  system: string;
  parent_id: string;
  group: GroupId;
  level: 1 | 2 | 3;
  geometry_status: GeometryStatus;
  source_reference: string;
  material: string;
  description: string;
  note: string;
  specs: [string, string][];
  related: string[];
  bundle: Bundle;
  pivot: Vec3;
  bounds: { min: Vec3; max: Vec3 };
  explode_vector: [Vec3, Vec3, Vec3];
  window: [number, number];
  bench: Vec3;
  triangles: number;
}

export const registry = raw as unknown as { device: string; model: string; platform: string; sources: Record<string, string>; parts: Part[] };
export const PARTS: readonly Part[] = registry.parts;
export const partById: ReadonlyMap<string, Part> = new Map(PARTS.map((p) => [p.part_id, p]));
export const getPart = (id: string): Part => {
  const p = partById.get(id);
  if (!p) throw new Error(`Unknown part id: ${id}`);
  return p;
};
/** Camera family of a part ("wide", "tele", ...) or null for everything else. */
export const familyOf = (p: Part): string | null => (p.bundle === 'optics' ? p.part_id.split('-')[0]! : null);
/** Size in millimetres. */
export const sizeOf = (p: Part): Vec3 => [0, 1, 2].map((i) => (p.bounds.max[i]! - p.bounds.min[i]!) * 1000) as unknown as Vec3;
export const relatedTo = (p: Part): string[] =>
  p.related.length ? p.related : PARTS.filter((q) => q !== p && q.group === p.group && q.system === p.system && !q.part_id.startsWith('screw-')).slice(0, 4).map((q) => q.part_id);
