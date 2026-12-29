import { contextBridge, ipcRenderer } from 'electron';
import type { PetButton, PetView } from '../core/types.ts';

const on = <T>(channel: string) => (cb: (v: T) => void): void => { ipcRenderer.on(channel, (_e, v: T) => cb(v)); };
const api = {
  onView: on<PetView>('pet:view'),
  onHome: on<number>('pet:home'),
  onMouse: on<{ x: number; y: number }>('pet:mouse'),
  ready: () => ipcRenderer.send('pet:ready'),
  press: (id: PetButton, text?: string) => ipcRenderer.send('pet:press', id, text),
  play: (kind: string) => ipcRenderer.send('pet:play', kind),
  solid: (yes: boolean) => ipcRenderer.send('pet:solid', yes),
  typing: (yes: boolean) => ipcRenderer.send('pet:typing', yes),
  drag: (step: 'start' | 'move' | 'end', x: number, y: number) => ipcRenderer.send('pet:drag', step, x, y),
  toggle: () => ipcRenderer.send('pet:toggle'),
  open: (page: string, focusAdd: boolean) => ipcRenderer.send('pet:open', page, focusAdd),
};
export type PetApi = typeof api;
contextBridge.exposeInMainWorld('tokka', api);
