const { createClient } = require('@supabase/supabase-js');
const env = require('./env');

// Service-role client — server-side only, never expose this key to the browser.
const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

module.exports = supabase;
