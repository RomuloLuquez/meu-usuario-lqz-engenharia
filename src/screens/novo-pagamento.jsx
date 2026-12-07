// Novo pagamento (formulário). Entra no módulo Financeiro.
import { useObra } from '../lib/ObraContext'
import { EmConstrucao } from '../components'

export function NovoPagamento({ goto }) {
  const { obra } = useObra()
  return (
    <EmConstrucao titulo="Novo pagamento" onVoltar={() => goto('conciliacao')}
      texto={`Foto do comprovante, fornecedor, data, valor, forma e categoria. O pagamento nasce preso à obra ${obra.codigo}, como "Sem nota".`} />
  )
}
