import { createClient } from '@supabase/supabase-js'
import { config } from '../config.js'

// Server-side client using the SERVICE key. This bypasses RLS and must never
// run in the browser — it lives only in this backend. Lazily created so routes
// that don't touch the DB (e.g. /process) work even if Supabase isn't set.
let _client = null

export function supabase() {
  if (!_client) {
    if (!config.supabaseUrl || !config.supabaseServiceKey) {
      throw new Error('Supabase is not configured (SUPABASE_URL / SUPABASE_SERVICE_KEY).')
    }
    _client = createClient(config.supabaseUrl, config.supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return _client
}
