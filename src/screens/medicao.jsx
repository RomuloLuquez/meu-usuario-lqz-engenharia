// Medição do mês. Só o Gestor. Entra no módulo Medição.
import { useObra } from '../lib/ObraContext'
import { EmConstrucao } from '../components'

export function Medicao({ goto }) {
  const { obra } = useObra()
  return (
    <EmConstrucao titulo="Medição do mês" onVoltar={() => goto('obra', { aba: 'Medição' })}
      texto={`Quantidade medida de cada serviço da obra ${obra.codigo} no mês, já sugerida pelo % realizado do cronograma. Rascunho, Enviada e Aprovada (que trava a tela).`} />
  )
}
