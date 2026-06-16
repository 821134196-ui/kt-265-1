import { CURVE_PRESETS } from './curves';
import { SURFACE_PRESETS } from './surfaces';

export { CURVE_PRESETS } from './curves';
export { SURFACE_PRESETS } from './surfaces';
export type { PresetEntry } from './preset-types';

export const ALL_PRESETS = [...CURVE_PRESETS, ...SURFACE_PRESETS];
