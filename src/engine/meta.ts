// human-muscle-rig 메타데이터 중 이 앱이 쓰는 부분 (원본 스키마: robin38n/human-muscle-rig, CC BY 4.0)
export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
export interface Joint {
  name: string; parent: string | null; position: Vec3; dof: Record<string, Vec3>;
  limits?: Record<string, { limit: [number, number]; easy: [number, number] }>;
  ease?: { of: string; share: number }; keeps?: string; driven?: boolean;
}
export interface Meta {
  attribution: string;
  palette: { cells: number; cellPixels: number; rows: number; width: number; height: number; shadeMin: number };
  layers: { id: string; index: number; cells: [number, number]; defaultColor: Vec3 }[];
  joints: Joint[];
  structures: { id: string; cell: number; layer: string; surface?: string[] }[];
  patches: { cell: number; covering: string; deep?: string[] }[];
  groups: Record<string, string[]>;
  anchors: Record<string, { joint: string; offset?: Vec3; along?: Vec3; back?: Vec3 }>;
  chains?: Record<string, string[]>;
  drivers?: {
    shoulder_rhythm?: { arm: string; from: number; share: number; limit: number; split: Record<string, number> };
    with?: Record<string, Record<string, number>>;
    follow?: { joint: string; of: string; point: Vec3 }[];
  };
}
