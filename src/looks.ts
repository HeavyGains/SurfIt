import { BOARDS, BoardLook } from './boards';

/* Surfer and board looks picked on the title screen. All free for now.
   Later steps lock some of these behind stars or best score. The choice is saved on the device. */
export interface SurferLook { id: 'male'|'female'; name: string; top: number; bottom: number; skin: number; hair: number; }
/* the two rigged Tripo surfers; the colours only tint the hidden shape-built stand-in that poses them */
export const SURFERS: SurferLook[] = [
  { id: 'male', name: 'Male', top: 0xff6b4a, bottom: 0x2a40c8, skin: 0xe8b48a, hair: 0x4a2c1a },
  { id: 'female', name: 'Female', top: 0xff6b4a, bottom: 0x2a40c8, skin: 0xe8b48a, hair: 0x5a3420 },
];
/* colours for the rigged surfer's skin, hair and shorts; the first of each list (null) keeps the model as painted */
export interface Tint { name: string; c: number | null; show: number; }
export const SKINS: Tint[] = [
  { name: 'Tan', c: null, show: 0xee9f62 }, { name: 'Fair', c: 0xf6cfb0, show: 0xf6cfb0 }, { name: 'Light brown', c: 0xd99a6a, show: 0xd99a6a },
  { name: 'Brown', c: 0xa86a42, show: 0xa86a42 }, { name: 'Dark brown', c: 0x7a4a2c, show: 0x7a4a2c }, { name: 'Deep', c: 0x553320, show: 0x553320 },
];
export const HAIRS: Tint[] = [
  { name: 'Brown', c: null, show: 0x5a3422 }, { name: 'Black', c: 0x2a221e, show: 0x2a221e }, { name: 'Blonde', c: 0xf0cc80, show: 0xf0cc80 },
  { name: 'Auburn', c: 0xc0502a, show: 0xc0502a }, { name: 'Teal', c: 0x3fd0d0, show: 0x3fd0d0 }, { name: 'Pink', c: 0xff6fae, show: 0xff6fae },
];
export const SHORTS: Tint[] = [
  { name: 'Blue', c: null, show: 0x2142b8 }, { name: 'Coral', c: 0xff6b4a, show: 0xff6b4a }, { name: 'Green', c: 0x22b07d, show: 0x22b07d },
  { name: 'Yellow', c: 0xf7c63a, show: 0xf7c63a }, { name: 'Black', c: 0x2a2a34, show: 0x2a2a34 }, { name: 'Purple', c: 0x9b5de5, show: 0x9b5de5 },
];
export const TOPS: Tint[] = [
  { name: 'Red', c: null, show: 0xe8432e }, { name: 'Sky', c: 0x58b8f0, show: 0x58b8f0 }, { name: 'Mint', c: 0x4fd8a8, show: 0x4fd8a8 },
  { name: 'Sun', c: 0xf7c63a, show: 0xf7c63a }, { name: 'Black', c: 0x2a2a34, show: 0x2a2a34 }, { name: 'Purple', c: 0x9b5de5, show: 0x9b5de5 },
];
export interface Looks { surfer: SurferLook; board: BoardLook; skin: Tint; hair: Tint; shorts: Tint; top: Tint; }
const KEY = 'surfit.looks.v1';
const byName = (list: Tint[], n: any) => list.find(t => t.name === n) || list[0];
export function loadLooks(): Looks {
  let raw: any = {};
  try { raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { /* first run or blocked */ }
  return { surfer: SURFERS.find(s => s.id === raw.surfer) || SURFERS[0], board: BOARDS.find(b => b.id === raw.board) || BOARDS[0],
    skin: byName(SKINS, raw.skin), hair: byName(HAIRS, raw.hair), shorts: byName(SHORTS, raw.shorts), top: byName(TOPS, raw.top) };
}
export function saveLooks(l: Looks): void {
  try { localStorage.setItem(KEY, JSON.stringify({ surfer: l.surfer.id, board: l.board.id, skin: l.skin.name, hair: l.hair.name, shorts: l.shorts.name, top: l.top.name })); } catch (_) { /* not saved */ }
}
