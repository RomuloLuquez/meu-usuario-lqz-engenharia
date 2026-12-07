// Nova nota fiscal (formulário). Entra no módulo Financeiro.
import { useObra } from '../lib/ObraContext'
import { EmConstrucao } from '../components'

export function NovaNota({ goto }) {
  const { obra } = useObra()
  return (
    <EmConstrucao titulo="Nova nota fiscal" onVoltar={() => goto('conciliacao')}
      texto={`Arquivo da nota, fornecedor, número, emissão e valor. A nota nasce presa à obra ${obra.codigo}, como "Sem pagamento", e não aceita fornecedor + número repetidos.`} />
  )
}
