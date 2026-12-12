import { BOARDS, BoardLook } from './boards';

/* Surfer and board looks picked on the title screen. All free for now.
   Later steps lock some of these behind stars or best score. The choice is saved on the device. */
export interface SurferLook { id: 'male'|'female'; name: string; top: number; bottom: number; skin: number; hair: number; }
/* the two rigged Tripo surfers; the colours only tint the hidden shape-built stand-in that poses them */
export const SURFERS: SurferLook[] = [
  { id: 'male', name: 'Male', top: 0xff6b4a, bottom: 0x2a40c8, skin: 0xe8b48a, hair: 0x4a2c1a },
  { id: 'female', name: 'Female', top: 0xff6b4a, bottom: 0x2a40c8, skin: 0xe8b48a, hair: 0x5a3420 },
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
