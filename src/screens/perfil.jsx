// Meu perfil — todos os perfis.
import { useState } from 'react'
import { Cabecalho, Bloco } from '../components'
import { rotuloDoPapel } from '../lib/acesso'
import { pedirLinkDeSenha } from '../lib/dados'

export function MeuPerfil({ perfil, onSair, avisar }) {
  const [enviando, setEnviando] = useState(false)

  async function trocarSenha() {
    setEnviando(true)
    const { erro } = await pedirLinkDeSenha(perfil.email, window.location.origin)
    setEnviando(false)
    avisar(erro ?? `Enviamos um link para ${perfil.email}. Abra o e-mail para criar a senha nova.`)
  }

  return (
    <>
      <Cabecalho titulo="Meu perfil" />
      <div className="miolo">
        <Bloco titulo="Seus dados">
          <div className="ficha">
            <div><span className="rotulo">Nome</span><b>{perfil.nome}</b></div>
            <div><span className="rotulo">E-mail</span><b>{perfil.email}</b></div>
            <div><span className="rotulo">Perfil</span><b>{rotuloDoPapel(perfil.role)}</b></div>
          </div>
        </Bloco>
        <div className="acoes">
          <button type="button" className="btn" disabled={enviando} onClick={trocarSenha}>{enviando ? 'Enviando…' : 'Trocar senha'}</button>
          <button type="button" className="btn escuro" onClick={onSair}>Sair</button>
        </div>
      </div>
    </>
  )
}
