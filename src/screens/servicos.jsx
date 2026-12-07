// Serviços da obra (itens do contrato, com preço). Só o Gestor. Entra no módulo Medição.
import { useObra } from '../lib/ObraContext'
import { EmConstrucao } from '../components'

export function Servicos({ goto }) {
  const { obra } = useObra()
  return (
    <EmConstrucao titulo="Serviços da obra" onVoltar={() => goto('obra', { aba: 'Medição' })}
      texto={`Item, descrição, unidade, quantidade e preço unitário de cada serviço da obra ${obra.codigo}. É daqui que nascem o cronograma e a medição.`} />
  )
}
