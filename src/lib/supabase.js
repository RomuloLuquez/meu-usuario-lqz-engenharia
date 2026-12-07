import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
// Chave publicável (sb_publishable_...). As chaves entram na Etapa 7, no .env.local.
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY

// Enquanto o app roda com dados de exemplo, não há chave: a conexão fica nula
// em vez de quebrar o app na partida.
export const supabase = url && key ? createClient(url, key) : null
