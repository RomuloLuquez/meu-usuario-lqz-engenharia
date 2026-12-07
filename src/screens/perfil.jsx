// Meu perfil — todos os perfis.
import { Cabecalho, Bloco } from '../components'

export function MeuPerfil({ perfil, onSair, avisar }) {
  return (
    <>
      <Cabecalho titulo="Meu perfil" />
      <div className="miolo">
        <Bloco titulo="Seus dados">
          <div className="ficha">
            <div><span className="rotulo">Nome</span><b>{perfil.nome}</b></div>
            <div><span className="rotulo">E-mail</span><b>{perfil.email}</b></div>
            <div><span className="rotulo">Perfil</span><b>{perfil.role}</b></div>
          </div>
        </Bloco>
        <div className="acoes">
          <button type="button" className="btn" onClick={() => avisar('Trocar senha entra junto com o login de verdade')}>Trocar senha</button>
          <button type="button" className="btn escuro" onClick={onSair}>Sair</button>
        </div>
      </div>
    </>
  )
}
