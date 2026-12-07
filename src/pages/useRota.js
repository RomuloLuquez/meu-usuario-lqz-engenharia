// Navegação por estado (sem endereço no navegador), presa à obra escolhida.
// Quando a obra muda, a tela de detalhe volta para a lista dela (`pais`):
// um pagamento aberto da obra A nunca fica na tela depois de trocar para a B.
import { useState } from 'react'
import { useObra } from '../lib/ObraContext'

export function useRota(telaInicial, pais = {}) {
  const { obraId } = useObra()
  const [rota, setRota] = useState({ screen: telaInicial, params: {}, obraId })
  const goto = (screen, params = {}) => {
    setRota({ screen, params, obraId })
    window.scrollTo({ top: 0 })
  }
  const atual = rota.obraId === obraId
    ? rota
    : { screen: pais[rota.screen] ?? rota.screen, params: {}, obraId }
  return [atual, goto]
}
