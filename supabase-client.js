
const SUPABASE_URL = 'https://rhbxffytrszeiivgusjo.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_7seoxidvmIxdGcjRRO0KJQ_FEVrGzyt';

window.mosqueSupabase = null;

if (!window.supabase?.createClient) {
  console.error('Supabase JavaScript client did not load from its CDN.');
} else if (
  SUPABASE_URL === 'YOUR_SUPABASE_PROJECT_URL'
  || SUPABASE_PUBLISHABLE_KEY === 'YOUR_SUPABASE_PUBLISHABLE_KEY'
) {
  console.warn('Add your Supabase project URL and publishable key in supabase-client.js.');
} else {
  try {
    window.mosqueSupabase = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY,
    );
  } catch (error) {
    console.error('Unable to initialise the Supabase client.', error);
  }
}
