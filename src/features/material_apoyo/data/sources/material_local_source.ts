import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage, isJsonObject, STUDY_POSITIONS_KEY } from '../../../../core/storage/app_storage';

export interface MaterialItem {
  id: string;
  category: string;
  title: string;
  is_custom?: boolean;
  content: string;
}

export interface MaterialCategory {
  id: string;
  label: string;
  updatedAt: number;
  deletedAt?: number;
}

export interface MaterialPosition { category: string; itemId: string; }

const MATERIALS_KEY = 'be_material_custom';
const CATEGORIES_KEY = 'be_material_categories';

export const materialLocalSource = {
  getDefaultMaterials(): Promise<MaterialItem[]> {
    return httpGetJson<MaterialItem[]>('/data/material_apoyo.json');
  },
  getCustomMaterials(): MaterialItem[] {
    return appStorage.getJson<MaterialItem[]>(MATERIALS_KEY, []);
  },
  saveCustomMaterials(materials: MaterialItem[]): void {
    appStorage.setJson(MATERIALS_KEY, materials);
  },
  getCustomCategories(): MaterialCategory[] {
    return appStorage.getJson<MaterialCategory[]>(CATEGORIES_KEY, []);
  },
  saveCustomCategories(categories: MaterialCategory[]): void {
    appStorage.setJson(CATEGORIES_KEY, categories);
  },
  getPosition(): MaterialPosition | null {
    const position = appStorage.getJson<Record<string, unknown>>(STUDY_POSITIONS_KEY, {}).material_apoyo;
    return isJsonObject(position)
      && typeof position.category === 'string' && position.category.length > 0
      && typeof position.itemId === 'string' && position.itemId.length > 0
      ? { category: position.category, itemId: position.itemId }
      : null;
  },
  savePosition(position: MaterialPosition): void {
    const positions = appStorage.getJson<Record<string, unknown>>(STUDY_POSITIONS_KEY, {});
    appStorage.setJson(STUDY_POSITIONS_KEY, { ...positions, material_apoyo: position });
  },
};
