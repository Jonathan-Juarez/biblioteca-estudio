import { appStorage } from '../storage/app_storage';

// Canal bidireccional persistente entre ventana principal y /projector
export interface ProjectorPayload {
  type: 'verse' | 'hymn' | 'theme-cover' | 'hymn-cover' | 'youtube-video' | 'clear';
  title?: string;
  content?: string;
  reference?: string;
  videoId?: string;
  versionLabel?: string;
  cornerBadge?: string;
  coverSrc?: string;
  bgColor?: string;
  bgSrc?: string;
  isBlackout?: boolean;
  slideCurrent?: number;
  slideTotal?: number;
  themeName?: string;
  slides?: Omit<ProjectorPayload, 'slides'>[];
}

export type ProjectorCommand = 'prev' | 'next' | 'close';
export type ProjectorVideoCommand = { action: 'play' | 'pause' | 'seek' | 'volume'; value?: number };
export interface ProjectorVideoStatus { currentTime: number; duration: number; isPlaying: boolean; error?: string; }
type PresenceEvent = { kind: 'hello' | 'bye' | 'fullscreen'; fullscreen: boolean };

const CHANNEL_NAME = 'be_web_projector';
const CMD_CHANNEL_NAME = 'be_web_projector_cmd';
const VIDEO_CMD_CHANNEL_NAME = 'be_web_projector_video_cmd';
const VIDEO_STATUS_CHANNEL_NAME = 'be_web_projector_video_status';
const PRESENCE_CHANNEL_NAME = 'be_web_projector_presence';
const LOCK_NAME = 'be_web_projector_alive';
const SCREEN_STORAGE_KEY = 'be_projector_screen';
export const PROJECTOR_STORAGE_KEY = 'be_projector_state';

export interface ProjectorScreen {
  id: string;
  label: string;
  isPrimary: boolean;
  availLeft: number;
  availTop: number;
  availWidth: number;
  availHeight: number;
}

const channels = new Map<string, BroadcastChannel>();
function getChannel(name: string): BroadcastChannel {
  let ch = channels.get(name);
  if (!ch) { ch = new BroadcastChannel(name); channels.set(name, ch); }
  return ch;
}

async function queryScreenPlacement(): Promise<ScreenDetailed[] | null> {
  const win = window as Window & { getScreenDetails?: () => Promise<{ screens: ScreenDetailed[] }> };
  if (typeof win.getScreenDetails !== 'function') return null;
  try {
    if (navigator.permissions?.query) {
      for (const name of ['window-management', 'window-placement']) {
        try {
          const status = await navigator.permissions.query({ name: name as PermissionName });
          if (status.state === 'denied') return null;
          break;
        } catch { /* probar siguiente nombre */ }
      }
    }
    const details = await win.getScreenDetails();
    return details.screens;
  } catch { return null; }
}

interface ScreenDetailed { label?: string; isPrimary?: boolean; availLeft: number; availTop: number; availWidth: number; availHeight: number; }

function toProjectorScreen(screen: ScreenDetailed, index: number): ProjectorScreen {
  const baseLabel = screen.label?.trim() || `Pantalla ${index + 1}`;
  return {
    id: `${screen.availLeft}_${screen.availTop}_${screen.availWidth}x${screen.availHeight}`,
    label: `${baseLabel}${screen.isPrimary ? ' (Principal)' : ''}`,
    isPrimary: Boolean(screen.isPrimary),
    availLeft: screen.availLeft,
    availTop: screen.availTop,
    availWidth: screen.availWidth,
    availHeight: screen.availHeight,
  };
}

let remoteAlive = false;
function syncRemoteLock() {
  if (typeof navigator === 'undefined' || !navigator.locks?.query) return;
  void navigator.locks.query().then((state) => {
    remoteAlive = Boolean(state.held?.some((lock) => lock.name === LOCK_NAME));
  }).catch(() => undefined);
}

if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
  syncRemoteLock();
  window.addEventListener('focus', syncRemoteLock);
  getChannel(PRESENCE_CHANNEL_NAME).addEventListener('message', (event: MessageEvent<PresenceEvent>) => {
    if (event.data.kind === 'hello' || event.data.kind === 'fullscreen') remoteAlive = true;
    else if (event.data.kind === 'bye') remoteAlive = false;
  });
}

export const projectorChannel = {
  popupRef: null as Window | null,

  getSavedScreen(): ProjectorScreen | null {
    return appStorage.getJson<ProjectorScreen | null>(SCREEN_STORAGE_KEY, null);
  },

  saveScreen(screen: ProjectorScreen | null): void {
    if (!screen) appStorage.remove(SCREEN_STORAGE_KEY);
    else appStorage.setJson(SCREEN_STORAGE_KEY, screen);
  },

  async detectScreens(): Promise<ProjectorScreen[]> {
    const raw = await queryScreenPlacement();
    if (!raw) throw new Error('Tu navegador no permite detectar pantallas o el permiso fue denegado. Puedes arrastrar la ventana del proyector al segundo monitor.');
    const mapped = raw.map(toProjectorScreen);
    const saved = this.getSavedScreen();
    if (!saved || !mapped.some((s) => s.id === saved.id)) {
      const preferred = mapped.find((s) => !s.isPrimary) ?? mapped[0] ?? null;
      this.saveScreen(preferred);
    }
    return mapped;
  },

  // Abre /projector solo si no hay una ventana viva; nunca recarga ni roba foco
  openWindow(): void {
    const isMobile = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768);
    if (isMobile) {
      const tab = window.open('/projector', '_blank');
      if (!tab) window.location.assign('/projector');
      this.popupRef = tab;
      return;
    }
    if (this.popupRef?.closed) { this.popupRef = null; remoteAlive = false; }
    if (this.popupRef || remoteAlive) return;

    const saved = this.getSavedScreen();
    const left = saved?.availLeft ?? 0;
    const top = saved?.availTop ?? 0;
    const w = saved?.availWidth ?? (window.screen.availWidth || 1280);
    const h = saved?.availHeight ?? (window.screen.availHeight || 720);
    const screensPromise = saved ? null : queryScreenPlacement();
    this.popupRef = window.open('/projector', 'be_projector', `popup=yes,left=${left},top=${top},width=${w},height=${h}`);
    if (!this.popupRef) this.popupRef = window.open('/projector', '_blank');
    if (!this.popupRef) return;

    if (screensPromise) {
      void screensPromise.then((screens) => {
        if (!screens?.length) return;
        const mapped = screens.map(toProjectorScreen);
        const target = mapped.find((s) => !s.isPrimary) ?? mapped[0];
        if (!target) return;
        this.saveScreen(target);
        if (!this.popupRef || this.popupRef.closed || this.popupRef.document.fullscreenElement) return;
        this.popupRef.moveTo(target.availLeft, target.availTop);
        this.popupRef.resizeTo(target.availWidth, target.availHeight);
      }, () => undefined);
    }
  },

  closeWindow(): void {
    if (this.popupRef && !this.popupRef.closed) this.popupRef.close();
    else if (remoteAlive) this.sendCommand('close');
    this.popupRef = null;
    remoteAlive = false;
  },

  isOpen(): boolean {
    if (this.popupRef?.closed) { this.popupRef = null; remoteAlive = false; }
    return Boolean(this.popupRef || remoteAlive);
  },

  // Adquiere un Web Lock mientras /projector vive y avisa presencia al opener
  acquireLock(): () => void {
    let release: (() => void) | undefined;
    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      void navigator.locks.request(LOCK_NAME, () => new Promise<void>((resolve) => { release = resolve; })).catch(() => undefined);
    }
    this.notifyPresence('hello', Boolean(document.fullscreenElement));
    return () => {
      this.notifyPresence('bye', false);
      release?.();
    };
  },

  notifyPresence(kind: PresenceEvent['kind'], fullscreen: boolean): void {
    getChannel(PRESENCE_CHANNEL_NAME).postMessage({ kind, fullscreen } satisfies PresenceEvent);
  },

  getLatest(): ProjectorPayload {
    return appStorage.getJson<ProjectorPayload>(PROJECTOR_STORAGE_KEY, {
      type: 'clear',
      title: 'Modo Proyector',
      content: 'Esperando versículo o himno desde la ventana principal.',
    });
  },

  send(payload: ProjectorPayload): void {
    appStorage.setJson(PROJECTOR_STORAGE_KEY, payload);
    getChannel(CHANNEL_NAME).postMessage(payload);
  },

  subscribe(onMessage: (payload: ProjectorPayload) => void): () => void {
    const ch = getChannel(CHANNEL_NAME);
    const handler = (event: MessageEvent<ProjectorPayload>) => onMessage(event.data);
    ch.addEventListener('message', handler);
    return () => ch.removeEventListener('message', handler);
  },

  sendCommand(cmd: ProjectorCommand): void { getChannel(CMD_CHANNEL_NAME).postMessage(cmd); },

  subscribeCommands(onCmd: (cmd: ProjectorCommand) => void): () => void {
    const ch = getChannel(CMD_CHANNEL_NAME);
    const handler = (event: MessageEvent<ProjectorCommand>) => onCmd(event.data);
    ch.addEventListener('message', handler);
    return () => ch.removeEventListener('message', handler);
  },

  sendVideoCommand(command: ProjectorVideoCommand): void { getChannel(VIDEO_CMD_CHANNEL_NAME).postMessage(command); },

  subscribeVideoCommands(onCommand: (command: ProjectorVideoCommand) => void): () => void {
    const ch = getChannel(VIDEO_CMD_CHANNEL_NAME);
    const handler = (event: MessageEvent<ProjectorVideoCommand>) => onCommand(event.data);
    ch.addEventListener('message', handler);
    return () => ch.removeEventListener('message', handler);
  },

  sendVideoStatus(status: ProjectorVideoStatus): void { getChannel(VIDEO_STATUS_CHANNEL_NAME).postMessage(status); },

  subscribeVideoStatus(onStatus: (status: ProjectorVideoStatus) => void): () => void {
    const ch = getChannel(VIDEO_STATUS_CHANNEL_NAME);
    const handler = (event: MessageEvent<ProjectorVideoStatus>) => onStatus(event.data);
    ch.addEventListener('message', handler);
    return () => ch.removeEventListener('message', handler);
  },
};
