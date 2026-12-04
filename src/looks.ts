import { BOARDS, BoardLook } from './boards';

/* Surfer and board looks picked on the title screen. All free for now.
   Later steps lock some of these behind stars or best score. The choice is saved on the device. */
export interface SurferLook { id: string; name: string; top: number; bottom: number; skin: number; hair: number; }
export const SURFERS: SurferLook[] = [
  { id: 'coral', name: 'Coral', top: 0xff6b4a, bottom: 0x24335a, skin: 0xb5764f, hair: 0x2b1a14 },
  { id: 'lagoon', name: 'Lagoon', top: 0x2fc7b6, bottom: 0x3a2a4a, skin: 0xe0a982, hair: 0xe8c06a },
  { id: 'dusk', name: 'Dusk', top: 0x7a4fd6, bottom: 0x1d2236, skin: 0x8a5634, hair: 0x14101a },
  { id: 'sunny', name: 'Sunny', top: 0xffc46b, bottom: 0x2d6b8a, skin: 0xf0c3a0, hair: 0xa8452a },
];
const KEY = 'surfit.looks.v1';
export function loadLooks(): { surfer: SurferLook; board: BoardLook } {
  let raw: any = {};
  try { raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { /* first run or blocked */ }
  return { surfer: SURFERS.find(s => s.id === raw.surfer) || SURFERS[0], board: BOARDS.find(b => b.id === raw.board) || BOARDS[0] };
}
export function saveLooks(surfer: string, board: string): void {
  try { localStorage.setItem(KEY, JSON.stringify({ surfer, board })); } catch (_) { /* not saved */ }
}
