import { Marca } from '../components'

// Conta que não entra no app: esperando liberação ou bloqueada.
const TEXTOS = {
  aguardando: ['Aguardando aprovação', 'Aguardando aprovação do administrador. Assim que ele liberar a sua conta, você verá as obras em que trabalha.'],
  bloqueado: ['Conta bloqueada', 'Conta bloqueada. Contate o administrador.'],
  erro: ['Não foi possível entrar', null],
}

export function Aguardando({ motivo = 'aguardando', texto, onSair, onTentarDeNovo }) {
  const [titulo, padrao] = TEXTOS[motivo] ?? TEXTOS.aguardando
  return (
    <div className="entrada">
      <div className="entrada-caixa">
        <Marca />
        <h1>{titulo}</h1>
        <p role={motivo === 'erro' ? 'alert' : undefined}>{texto ?? padrao}</p>
        <div className="entrada-acoes">
          {onTentarDeNovo && <button type="button" className="btn principal cheio" onClick={onTentarDeNovo}>Tentar de novo</button>}
          <button type="button" className="btn cheio" onClick={onSair}>Sair</button>
        </div>
      </div>
    </div>
  )
}
