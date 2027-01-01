import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

// Cliente único de Supabase; null si la app corre sin configuración de nube
export const supabaseClient: SupabaseClient | null = url && key ? createClient(url, key) : null;
