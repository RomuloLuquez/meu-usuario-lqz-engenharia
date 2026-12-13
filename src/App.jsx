// Escolhe a casca certa pelo perfil de quem entrou.
// Nenhuma tela do app abre sem login: sem sessão, só a tela de entrada.
// Quem decide a casca é src/lib/acesso.js (cascaDoPerfil).
import { AuthProvider, useAuth } from './lib/AuthContext'
import { cascaDoPerfil } from './lib/acesso'
import Login, { NovaSenha } from './pages/Login'
import AppPrincipal from './pages/AppPrincipal'
import AppCliente from './pages/AppCliente'
import { Aguardando } from './screens/aguardando'

export default function App() {
  return <AuthProvider><Portao /></AuthProvider>
}

function Portao() {
  const { carregando, logado, perfil, erro, trocandoSenha, senhaTrocada, recarregarPerfil, sair } = useAuth()

  if (carregando) return <div className="entrada"><p style={{ color: '#fff' }}>Carregando…</p></div>
  if (trocandoSenha) return <NovaSenha onPronto={senhaTrocada} />
  if (!logado) return <Login />
  if (!perfil) return <Aguardando motivo="erro" texto={erro} onSair={sair} onTentarDeNovo={recarregarPerfil} />

  // `key`: trocar de pessoa remonta tudo, sem herdar obra nem tela da anterior.
  switch (cascaDoPerfil(perfil)) {
    case 'app': return <AppPrincipal key={perfil.id} perfil={perfil} onSair={sair} />
    case 'cliente': return <AppCliente key={perfil.id} perfil={perfil} onSair={sair} />
    case 'bloqueado': return <Aguardando motivo="bloqueado" onSair={sair} />
    default: return <Aguardando motivo="aguardando" onSair={sair} onTentarDeNovo={recarregarPerfil} />
  }
}
