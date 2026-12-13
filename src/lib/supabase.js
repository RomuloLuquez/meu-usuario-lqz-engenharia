import { createClient } from '@supabase/supabase-js'

// No navegador o Vite preenche import.meta.env; nos testes (Node puro) ele não existe.
const env = import.meta.env ?? {}
const url = env.VITE_SUPABASE_URL
// Só a chave publicável (sb_publishable_...). A secreta nunca entra no front.
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY

// Sem .env.local (ou nos testes), a conexão fica nula em vez de quebrar o app.
// Sessão guardada no navegador: recarregar a página não desloga.
export const supabase = url && key
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null
