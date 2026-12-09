import { appStorage } from '../../../../core/storage/app_storage';

export interface CustomBackground {
  id: string;
  name: string;
  dataUrl: string;
}

const CUSTOM_BGS_KEY = 'be_custom_bgs';

export const backgroundLocalSource = {
  getCustomBackgrounds(): CustomBackground[] {
    return appStorage.getJson<CustomBackground[]>(CUSTOM_BGS_KEY, []);
  },
  saveCustomBackgrounds(backgrounds: CustomBackground[]): void {
    appStorage.setJson(CUSTOM_BGS_KEY, backgrounds);
  },
};
