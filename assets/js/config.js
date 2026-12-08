// ==========================================================================
// Site configuration
// --------------------------------------------------------------------------
// Leave SUPABASE_URL and SUPABASE_ANON_KEY empty to run in local demo mode:
// accounts and progress are saved only in this browser. Good for testing in
// VS Code with Live Server.
//
// To go live, create a Supabase project, run supabase/schema.sql in its SQL
// editor, then paste the Project URL and the anon public key below.
// (Supabase dashboard > Project Settings > API.) The anon key is meant to be
// public. Row Level Security in schema.sql is what protects user data.
// ==========================================================================

export const CONFIG = {
  APP_NAME: 'Courseware',
  CONTACT_EMAIL: 'info@courseware.com',

  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
};

export const IS_LIVE = Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
