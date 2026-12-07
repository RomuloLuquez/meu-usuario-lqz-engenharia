import { Marca } from '../components'

// Conta criada e ainda não liberada pelo gestor (perfil Pendente).
export function Aguardando({ onSair }) {
  return (
    <div className="entrada">
      <div className="entrada-caixa">
        <Marca />
        <h1>Quase lá</h1>
        <p>Conta aguardando liberação do gestor. Assim que ele liberar, você verá as obras em que trabalha.</p>
        <button type="button" className="btn cheio" onClick={onSair}>Sair</button>
      </div>
    </div>
  )
}
