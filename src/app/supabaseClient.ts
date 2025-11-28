import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://gbzkhwddvsicchtxqqvf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdiemtod2RkdnNpY2NodHhxcXZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE0OTY2NzEsImV4cCI6MjA3NzA3MjY3MX0.oMTjwaBjkhdsVPdZ8jNY5BWsJr9-ahMFeN_u4t6437Y';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
