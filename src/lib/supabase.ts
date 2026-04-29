import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ncmjcualhfikapvmiffj.supabase.co';
const supabaseAnonKey = 'sb_publishable_7s-Llj8_md8ouuA1Ymiwvg_OJ46d0xM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);