/* Surf spots: everything that sets a spot's look (sky, sun, light, fog, water, distant islands, clouds, the
   coastline's colours) lives here, so a new spot is one more entry. The choice is saved on the device. */
export type V3 = [number, number, number];
export interface Spot {
  id: string; name: string;
  sunDir: V3;
  sky: { top: V3; mid: V3; low: V3; haze: V3; glow: V3; core: V3; disk: V3 };
  fog: number;
  hemi: [number, number, number]; sun: [number, number]; fill: [number, number]; spec: number;
  water: Record<'backDeep'|'backTop'|'glow'|'mid'|'deep'|'warm'|'glint'|'trough'|'flat'|'reef'|'foam'|'lipLight', number>;
  islands: [number, number]; clouds: [number, number, number];
  land: number[]; landGreen: number;
  swatch: string;
}
export const SPOTS: Spot[] = [
  { id: 'sunset', name: 'Sunset Reef', sunDir: [-0.85, 0.11, -0.52],
    sky: { top: [0.20, 0.11, 0.33], mid: [0.84, 0.34, 0.44], low: [0.99, 0.66, 0.47], haze: [1.0, 0.80, 0.63], glow: [1.0, 0.5, 0.22], core: [1.0, 0.82, 0.5], disk: [1.0, 0.96, 0.82] },
    fog: 0xf7a27a, hemi: [0xffc4a4, 0x1a6a78, 0.72], sun: [0xffa463, 0.55], fill: [0xffe0cf, 0.5], spec: 0x8a5a42,
    water: { backDeep: 0x0c4860, backTop: 0x1d7f8e, glow: 0x78f8dc, mid: 0x15a4a8, deep: 0x0a5670, warm: 0xffd2a0, glint: 0xfff2cf,
      trough: 0x12798a, flat: 0x22a59f, reef: 0x56d8c2, foam: 0xfff1e6, lipLight: 0xc8fff1 },
    islands: [0x6b3f72, 0x8a4f7a], clouds: [0xffb58f, 0xf39aa0, 0xffd0a8],
    land: [0xf3cf9c, 0xf3cf9c, 0xe9bd86, 0x5f9a5e, 0x3f7d55, 0x346a4e, 0x6a5576, 0x7b5a7c, 0x8a5f80], landGreen: 0x7fae5f,
    swatch: 'linear-gradient(180deg,#33204f,#d6566f 55%,#fca878)' },
  { id: 'lagoon', name: 'Midday Lagoon', sunDir: [-0.45, 0.78, -0.43],
    sky: { top: [0.16, 0.42, 0.86], mid: [0.40, 0.70, 0.96], low: [0.78, 0.91, 0.99], haze: [0.93, 0.98, 1.0], glow: [0.5, 0.45, 0.3], core: [1.0, 0.98, 0.85], disk: [1.0, 1.0, 0.95] },
    fog: 0xc4e8f4, hemi: [0xd6eefa, 0x1d6f7a, 0.62], sun: [0xfff2dc, 0.42], fill: [0xe0f2ff, 0.3], spec: 0x2c4650,
    water: { backDeep: 0x08506e, backTop: 0x127f9c, glow: 0x5ce8dc, mid: 0x0fa0b0, deep: 0x075a78, warm: 0xc8f6ee, glint: 0xffffff,
      trough: 0x0e7a92, flat: 0x1aa8ac, reef: 0x4cd6c6, foam: 0xffffff, lipLight: 0xb8f6ee },
    islands: [0x5f93a6, 0x7eaebe], clouds: [0xffffff, 0xf2f8ff, 0xe6f1fa],
    land: [0xfff2d6, 0xfff2d6, 0xf3e0b4, 0x4fae5e, 0x3a9554, 0x2f7f4c, 0x5f9a86, 0x6fa894, 0x84b8a8], landGreen: 0x8fd06a,
    swatch: 'linear-gradient(180deg,#2a6fd8,#7fbff2 55%,#d8f2fb)' },
  { id: 'moon', name: 'Moonlight Bay', sunDir: [-0.1, 0.14, -0.985],
    sky: { top: [0.02, 0.03, 0.10], mid: [0.06, 0.10, 0.24], low: [0.16, 0.24, 0.42], haze: [0.30, 0.40, 0.60], glow: [0.3, 0.38, 0.6], core: [0.3, 0.36, 0.55], disk: [0.22, 0.3, 0.52] },
    fog: 0x1c2c4c, hemi: [0x7f9ad8, 0x0a2a3a, 0.85], sun: [0xc8d8ff, 0.55], fill: [0x6a86c8, 0.35], spec: 0x8aa6e0,
    water: { backDeep: 0x041a34, backTop: 0x0b3658, glow: 0x5ef0e6, mid: 0x0c4c70, deep: 0x062a4a, warm: 0xb8d4ff, glint: 0xeaf2ff,
      trough: 0x093e5e, flat: 0x0e4f6e, reef: 0x1e8aa0, foam: 0xbffcf4, lipLight: 0x8ff6ee },
    islands: [0x0c1428, 0x141e38], clouds: [0x2a3858, 0x334266, 0x3c4c72],
    land: [0x6a7088, 0x6a7088, 0x5a6078, 0x1e3a3a, 0x18302f, 0x132828, 0x101a2c, 0x121e32, 0x16223a], landGreen: 0x2a4a44,
    swatch: 'radial-gradient(circle at 65% 35%,#f4f6ff 0 18%,#3a5a9a 22%,#0a1430 70%)' },
];
const KEY = 'surfit.spot.v1';
export function loadSpot(): Spot {
  let id = ''; try { id = localStorage.getItem(KEY) || ''; } catch (_) { /* blocked */ }
  return SPOTS.find(s => s.id === id) || SPOTS[0];
}
export function saveSpot(s: Spot): void { try { localStorage.setItem(KEY, s.id); } catch (_) { /* not saved */ } }
