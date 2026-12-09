import { appStorage } from '../storage/app_storage';

// Canal bidireccional de sincronización entre ventana principal y /projector
export interface ProjectorPayload {
  type: 'verse' | 'hymn' | 'theme-cover' | 'hymn-cover' | 'youtube-video' | 'clear';
  title?: string;
  content?: string;
  reference?: string;
  videoId?: string;
  versionLabel?: string;
  cornerBadge?: string;
  bgSrc?: string;
  isBlackout?: boolean;
  slideCurrent?: number;
  slideTotal?: number;
  themeName?: string;
}

export type ProjectorCommand = 'prev' | 'next' | 'close';
export type ProjectorVideoCommand = { action: 'play' | 'pause' | 'seek' | 'volume'; value?: number };
export interface ProjectorVideoStatus { currentTime: number; duration: number; isPlaying: boolean; error?: string; }

const CHANNEL_NAME = 'be_web_projector';
const CMD_CHANNEL_NAME = 'be_web_projector_cmd';
const VIDEO_CMD_CHANNEL_NAME = 'be_web_projector_video_cmd';
const VIDEO_STATUS_CHANNEL_NAME = 'be_web_projector_video_status';
const STORAGE_KEY = 'be_projector_state';

export const projectorChannel = {
  popupRef: null as Window | null,
  openWindow(): void {
    const isMobile = typeof window !== 'undefined' && (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768);
    if (isMobile) {
      const tab = window.open('/projector', '_blank');
      if (!tab) window.location.assign('/projector');
      this.popupRef = tab;
      return;
    }
    if (this.popupRef && !this.popupRef.closed) { this.popupRef.focus(); return; }
    const w = window.screen.availWidth || 1280;
    const h = window.screen.availHeight || 720;
    const screenApi = window as Window & { getScreenDetails?: () => Promise<{ screens: Array<{ isPrimary?: boolean; availLeft: number; availTop: number; availWidth: number; availHeight: number }> }> };
    const screensPromise = typeof screenApi.getScreenDetails === 'function' ? screenApi.getScreenDetails() : null;
    this.popupRef = window.open('/projector', 'be_projector', `popup=yes,left=0,top=0,width=${w},height=${h}`);
    if (!this.popupRef) this.popupRef = window.open('/projector', '_blank');
    if (screensPromise) {
      void screensPromise.then((details) => {
        const target = details.screens.find((screen) => !screen.isPrimary) ?? details.screens[0];
        if (!target || !this.popupRef || this.popupRef.closed) return;
        this.popupRef.moveTo(target.availLeft, target.availTop);
        this.popupRef.resizeTo(target.availWidth, target.availHeight);
      }, () => undefined);
    }
  },
  closeWindow(): void {
    if (this.popupRef && !this.popupRef.closed) this.popupRef.close();
    this.popupRef = null;
  },
  isOpen(): boolean { return Boolean(this.popupRef && !this.popupRef.closed); },
  getLatest(): ProjectorPayload {
    return appStorage.getJson<ProjectorPayload>(STORAGE_KEY, {
      type: 'clear',
      title: 'Modo Proyector',
      content: 'Esperando versículo o himno desde la ventana principal.',
    });
  },
  send(payload: ProjectorPayload): void {
    appStorage.setJson(STORAGE_KEY, payload);
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(payload);
    channel.close();
  },
  subscribe(onMessage: (payload: ProjectorPayload) => void): () => void {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<ProjectorPayload>) => onMessage(event.data);
    return () => channel.close();
  },
  sendCommand(cmd: ProjectorCommand): void {
    const channel = new BroadcastChannel(CMD_CHANNEL_NAME);
    channel.postMessage(cmd);
    channel.close();
  },
  subscribeCommands(onCmd: (cmd: ProjectorCommand) => void): () => void {
    const channel = new BroadcastChannel(CMD_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<ProjectorCommand>) => onCmd(event.data);
    return () => channel.close();
  },
  sendVideoCommand(command: ProjectorVideoCommand): void {
    const channel = new BroadcastChannel(VIDEO_CMD_CHANNEL_NAME);
    channel.postMessage(command);
    channel.close();
  },
  subscribeVideoCommands(onCommand: (command: ProjectorVideoCommand) => void): () => void {
    const channel = new BroadcastChannel(VIDEO_CMD_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<ProjectorVideoCommand>) => onCommand(event.data);
    return () => channel.close();
  },
  sendVideoStatus(status: ProjectorVideoStatus): void {
    const channel = new BroadcastChannel(VIDEO_STATUS_CHANNEL_NAME);
    channel.postMessage(status);
    channel.close();
  },
  subscribeVideoStatus(onStatus: (status: ProjectorVideoStatus) => void): () => void {
    const channel = new BroadcastChannel(VIDEO_STATUS_CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<ProjectorVideoStatus>) => onStatus(event.data);
    return () => channel.close();
  },
};
