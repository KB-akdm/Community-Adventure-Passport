/**
 * supabase.js - client singleton. Null when env vars are missing, so the app
 * still runs in local-only (guest) mode.
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;
export const PHOTO_API = import.meta.env.VITE_PHOTO_API_URL || '';
