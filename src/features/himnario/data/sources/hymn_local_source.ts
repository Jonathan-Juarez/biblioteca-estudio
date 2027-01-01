import { appStorage } from '../../../../core/storage/app_storage';
import { httpGetJson } from '../../../../core/network/http_client';
import type { Hymn, HymnVideoSelection } from '../../domain/entities/Hymn';

const VIDEO_OVERRIDES_KEY = 'be_hymn_video_overrides';
let defaultsPromise: Promise<Record<string, string>> | null = null;
let timingsPromise: Promise<Record<string, number[]>> | null = null;
let rawTimingsPromise: Promise<Record<string, number[]>> | null = null;

async function getDefaultVideos(): Promise<Record<string, string>> {
  defaultsPromise ??= httpGetJson<Record<string, string>>('/data/youtube_cache.json');
  try {
    return await defaultsPromise;
  } catch (error) {
    defaultsPromise = null;
    throw error;
  }
}

export const hymnLocalSource = {
  getHymns(): Promise<Hymn[]> { return httpGetJson<Hymn[]>('/data/himnos.json'); },
  getTimings(): Promise<Record<string, number[]>> {
    timingsPromise ??= httpGetJson<Record<string, number[]>>('/data/hymn_timings.json').catch(() => {
      timingsPromise = null;
      return {};
    });
    return timingsPromise;
  },
  getRawTimings(): Promise<Record<string, number[]>> {
    rawTimingsPromise ??= httpGetJson<Record<string, number[]>>('/data/hymn_timings_raw.json').catch(() => {
      rawTimingsPromise = null;
      return {};
    });
    return rawTimingsPromise;
  },
  async getVideoSelection(hymnNum: number): Promise<HymnVideoSelection> {
    const key = String(hymnNum);
    const overrides = appStorage.getJson<Record<string, string>>(VIDEO_OVERRIDES_KEY, {});
    if (Object.prototype.hasOwnProperty.call(overrides, key)) return { videoId: overrides[key], isCustom: true };
    const defaults = await getDefaultVideos();
    return { videoId: defaults[key] ?? null, isCustom: false };
  },
  saveVideoSelection(hymnNum: number, videoId: string): void {
    const overrides = appStorage.getJson<Record<string, string>>(VIDEO_OVERRIDES_KEY, {});
    appStorage.setJson(VIDEO_OVERRIDES_KEY, { ...overrides, [hymnNum]: videoId });
  },
  async resetVideoSelection(hymnNum: number): Promise<HymnVideoSelection> {
    const overrides = appStorage.getJson<Record<string, string>>(VIDEO_OVERRIDES_KEY, {});
    delete overrides[String(hymnNum)];
    appStorage.setJson(VIDEO_OVERRIDES_KEY, overrides);
    return this.getVideoSelection(hymnNum);
  },
};
