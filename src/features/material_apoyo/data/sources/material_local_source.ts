import { httpGetJson } from '../../../../core/network/http_client';
import { appStorage } from '../../../../core/storage/app_storage';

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
};
