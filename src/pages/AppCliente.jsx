// Casca do Cliente: só a obra dele — % de avanço e fotos visíveis. Nenhum custo.
import { ObraProvider, useObra } from '../lib/ObraContext'
import { Casca, Carregando, Vazio, EmConstrucao, useAviso } from '../components'
import { useRota } from './useRota'
import { MinhaObra, Fotos } from '../screens/minha-obra'
import { MeuPerfil } from '../screens/perfil'

const MENU = [
  { tela: 'minha-obra', rotulo: 'Minha obra', icone: 'obras' },
  { tela: 'fotos', rotulo: 'Fotos', icone: 'fotos' },
  { tela: 'perfil', rotulo: 'Meu perfil', icone: 'perfil' },
]

export default function AppCliente({ perfil, onSair }) {
  return <ObraProvider perfil={perfil}><Shell perfil={perfil} onSair={onSair} /></ObraProvider>
}

function Shell({ perfil, onSair }) {
  const { obraId, carregando } = useObra()
  const [rota, goto] = useRota('minha-obra')
  const [aviso, avisar] = useAviso()
  const p = { goto, avisar, perfil }

  let corpo
  if (carregando) corpo = <Carregando />
  else if (!obraId && rota.screen !== 'perfil') {
    corpo = <div className="miolo"><Vazio titulo="Nenhuma obra liberada" texto="Assim que o gestor liberar, sua obra aparece aqui." /></div>
  } else {
    switch (rota.screen) {
      case 'minha-obra': corpo = <MinhaObra {...p} />; break
      case 'fotos': corpo = <Fotos {...p} />; break
      case 'perfil': corpo = <MeuPerfil {...p} onSair={onSair} />; break
      default: corpo = <EmConstrucao titulo="Tela não encontrada" texto="" onVoltar={() => goto('minha-obra')} />
    }
  }

  return (
    <Casca perfil={perfil} menuLateral={[{ itens: MENU }]} menuInferior={MENU}
      ativos={[rota.screen]} goto={goto} onSair={onSair} aviso={aviso}>
      <div key={obraId ?? 'sem-obra'}>{corpo}</div>
    </Casca>
  )
}
