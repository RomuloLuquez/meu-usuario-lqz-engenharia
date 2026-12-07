// Escolhe a casca certa pelo perfil de quem entrou.
// Por enquanto o login é "de exemplo" (sem senha): a pessoa escolhe quem é.
// Na Etapa 7 isto vira supabase.auth + a linha em `profiles`.
import { useEffect, useState } from 'react'
import { buscarPerfil } from './lib/dados'
import Login from './pages/Login'
import AppGestor from './pages/AppGestor'
import AppCampo from './pages/AppCampo'
import AppCliente from './pages/AppCliente'
import { Aguardando } from './screens/aguardando'

const CHAVE_SESSAO = 'obra-em-dia:usuario-exemplo'

export default function App() {
  const [usuarioId, setUsuarioId] = useState(() => localStorage.getItem(CHAVE_SESSAO))
  const [perfil, setPerfil] = useState(null)

  useEffect(() => {
    if (!usuarioId) { setPerfil(null); return }
    buscarPerfil(usuarioId).then(({ data, erro }) => {
      if (erro) { localStorage.removeItem(CHAVE_SESSAO); setUsuarioId(null); return }
      setPerfil(data)
    })
  }, [usuarioId])

  function entrar(id) {
    localStorage.setItem(CHAVE_SESSAO, id)
    setUsuarioId(id)
  }
  function sair() {
    localStorage.removeItem(CHAVE_SESSAO)
    setUsuarioId(null)
  }

  if (!usuarioId) return <Login onEntrar={entrar} />
  if (!perfil) return <div className="entrada"><p style={{ color: '#fff' }}>Carregando…</p></div>
  // `key`: trocar de pessoa remonta tudo, sem herdar obra nem tela da anterior.
  if (perfil.role === 'Gestor') return <AppGestor key={perfil.id} perfil={perfil} onSair={sair} />
  if (perfil.role === 'Engenheiro de Campo') return <AppCampo key={perfil.id} perfil={perfil} onSair={sair} />
  if (perfil.role === 'Cliente') return <AppCliente key={perfil.id} perfil={perfil} onSair={sair} />
  return <Aguardando onSair={sair} />
}
