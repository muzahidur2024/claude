import { contextBridge, ipcRenderer } from 'electron';
import type { PanelState } from '../core/panel.ts';

const api = {
  onState: (cb: (s: PanelState) => void): void => { ipcRenderer.on('panel:state', (_e, s: PanelState) => cb(s)); },
  onFocusAdd: (cb: () => void): void => { ipcRenderer.on('panel:focus-add', () => cb()); },
  ready: () => ipcRenderer.send('panel:ready'),
  act: (name: string, ...args: unknown[]): Promise<unknown> => ipcRenderer.invoke('panel:act', name, ...args),
};
export type PanelApi = typeof api;
contextBridge.exposeInMainWorld('tokka', api);
