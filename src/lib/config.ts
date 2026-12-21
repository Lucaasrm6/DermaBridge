// The publishable key is meant to be public. Access is enforced by RLS policies
// (see supabase/migrations). Override both values with a .env file if needed.
export const supabaseUrl: string =
  import.meta.env.VITE_SUPABASE_URL || 'https://zrhuallwkmmzzomzcelg.supabase.co'
export const supabaseKey: string =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_2bjS3BmRc0ncE1iMpLQ_Lw_T7sbV3ux'
