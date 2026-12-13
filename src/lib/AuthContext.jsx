// Quem está logado, compartilhado pelo app inteiro.
// - Lê a sessão guardada (recarregar não desloga) e a linha de profiles da pessoa.
// - Segue as mudanças: entrar, sair, token renovado, volta do link "esqueci minha senha".
// - Relê o perfil quando a aba volta ao foco: bloqueio ou módulo novo vale sem F5.
import { createContext, useContext, useEffect, useState } from 'react'
import { aoMudarSessao, buscarMeuPerfil, sairDaConta, sessaoAtual } from './dados'
import { CHAVE_RECUPERACAO } from '../marcaRecuperacao'

const AuthContext = createContext(null)
const VAZIO = { id: null, perfil: null, erro: null }

export function AuthProvider({ children }) {
  const [usuarioId, setUsuarioId] = useState(undefined) // undefined = ainda lendo a sessão
  // O perfil e o erro guardam de qual conta são: trocar de conta nunca mostra o da anterior.
  const [conta, setConta] = useState(VAZIO)
  const [erroSessao, setErroSessao] = useState(null)
  const [trocandoSenha, setTrocandoSenha] = useState(() => sessionStorage.getItem(CHAVE_RECUPERACAO) === '1')
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    sessaoAtual().then(({ data, erro }) => {
      setErroSessao(erro)
      setUsuarioId(data?.user?.id ?? null)
    })
    return aoMudarSessao((evento, sessao) => {
      if (evento === 'PASSWORD_RECOVERY') {
        sessionStorage.setItem(CHAVE_RECUPERACAO, '1')
        setTrocandoSenha(true)
      }
      // Só troca o id quando a pessoa muda: token renovado não recarrega o perfil.
      setUsuarioId(sessao?.user?.id ?? null)
    })
  }, [])

  useEffect(() => {
    if (!usuarioId) return
    let vivo = true
    buscarMeuPerfil(usuarioId).then(({ data, erro }) => {
      if (!vivo) return
      setConta((atual) => {
        // Releitura que falhou (internet piscou) não derruba quem já estava dentro.
        if (erro && atual.id === usuarioId && atual.perfil) return atual
        // Nada mudou: mantém o mesmo objeto, para a tela não redesenhar à toa.
        if (!erro && atual.id === usuarioId && JSON.stringify(atual.perfil) === JSON.stringify(data)) return atual
        return { id: usuarioId, perfil: data, erro }
      })
    })
    return () => { vivo = false }
  }, [usuarioId, versao])

  useEffect(() => {
    const reler = () => setVersao((v) => v + 1)
    window.addEventListener('focus', reler)
    return () => window.removeEventListener('focus', reler)
  }, [])

  function esquecerTrocaDeSenha() {
    sessionStorage.removeItem(CHAVE_RECUPERACAO)
    setTrocandoSenha(false)
  }

  async function sair() {
    await sairDaConta()
    esquecerTrocaDeSenha()
    setUsuarioId(null)
  }

  const daConta = usuarioId && conta.id === usuarioId ? conta : VAZIO
  const valor = {
    carregando: usuarioId === undefined || (!!usuarioId && conta.id !== usuarioId),
    logado: !!usuarioId,
    perfil: daConta.perfil,
    erro: daConta.erro ?? erroSessao,
    // Sem sessão (link vencido), a tela de senha nova não abre: cai no login.
    trocandoSenha: trocandoSenha && !!usuarioId,
    senhaTrocada: esquecerTrocaDeSenha,
    recarregarPerfil: () => setVersao((v) => v + 1),
    sair,
  }
  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
