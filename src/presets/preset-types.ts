import type { FunctionType } from '@/types';

export interface PresetEntry {
  id: string;
  name: string;
  category: 'curve' | 'surface';
  type: FunctionType;
  expression: string;
  expressionY?: string;
  expressionZ?: string;
  description: string;
  parameters?: { name: string; min: number; max: number; step: number; value: number }[];
  ranges: { x: [number, number]; y: [number, number]; z?: [number, number] };
  tRange?: [number, number];
  uRange?: [number, number];
  vRange?: [number, number];
}
