// Casca do Engenheiro de Campo: só as obras dele, e NENHUM valor em reais
// nem contrato em tela nenhuma (critério de aceite do PRD).
import { lazy, Suspense } from 'react'
import { ObraProvider, useObra } from '../lib/ObraContext'
import { Casca, Carregando, Vazio, Atalhos, Cabecalho, EmConstrucao, useAviso } from '../components'
import { useRota } from './useRota'
// Qualidade chega num pacote à parte, só quando é aberta: o app inicial fica leve.
const Qualidade = lazy(() => import('../screens/qualidade').then((m) => ({ default: m.Qualidade })))
import { DiarioDeHoje } from '../screens/diario-hoje'
import { Diarios, Dia } from '../screens/diarios'
import { Planejamento } from '../screens/planejamento'
import { Equipamentos } from '../screens/equipamentos'
import { MeuPerfil } from '../screens/perfil'

const MENU_INFERIOR = [
  { tela: 'diario-hoje', rotulo: 'Hoje', icone: 'hoje' },
  { tela: 'planejamento', rotulo: 'Planejam.', icone: 'semana' },
  { tela: 'equipamentos', rotulo: 'Equipam.', icone: 'equip' },
  { tela: 'mais', rotulo: 'Mais', icone: 'mais' },
]
const MENU_LATERAL = [{ itens: [
  { tela: 'diario-hoje', rotulo: 'Diário de hoje', icone: 'hoje' },
  { tela: 'planejamento', rotulo: 'Planejamento', icone: 'semana' },
  { tela: 'equipamentos', rotulo: 'Equipamentos', icone: 'equip' },
  { tela: 'qualidade', rotulo: 'Qualidade', icone: 'qualidade' },
  { tela: 'diarios', rotulo: 'Diários anteriores', icone: 'diario' },
  { tela: 'perfil', rotulo: 'Meu perfil', icone: 'perfil' },
] }]
const ATALHOS_MAIS = [
  { tela: 'qualidade', rotulo: 'Qualidade', texto: 'Pendências da vistoria, FVS e Gemba Walk', icone: 'qualidade' },
  { tela: 'diarios', rotulo: 'Diários anteriores', texto: 'Os dias já lançados', icone: 'diario' },
  { tela: 'perfil', rotulo: 'Meu perfil', texto: 'Senha e saída', icone: 'perfil' },
]
const PAIS = { dia: 'diarios' }
const ACENDE = {
  'diario-hoje': ['diario-hoje', 'diario-hoje'], planejamento: ['planejamento', 'planejamento'],
  equipamentos: ['equipamentos', 'equipamentos'], diarios: ['diarios', 'mais'], dia: ['diarios', 'mais'],
  qualidade: ['qualidade', 'mais'], perfil: ['perfil', 'mais'], mais: ['', 'mais'],
}

export default function AppCampo({ perfil, onSair }) {
  return <ObraProvider perfil={perfil}><Shell perfil={perfil} onSair={onSair} /></ObraProvider>
}

function Shell({ perfil, onSair }) {
  const { obraId, carregando } = useObra()
  const [rota, goto] = useRota('diario-hoje', PAIS)
  const [aviso, avisar] = useAviso()
  const { screen, params } = rota
  const p = { goto, avisar, perfil }

  let corpo
  if (carregando) corpo = <Carregando />
  else if (!obraId && screen !== 'perfil') {
    corpo = <div className="miolo"><Vazio titulo="Você ainda não está em nenhuma obra" texto="Peça ao gestor para incluir você na obra em que trabalha." /></div>
  } else {
    switch (screen) {
      case 'diario-hoje': corpo = <DiarioDeHoje {...p} />; break
      case 'planejamento': corpo = <Planejamento {...p} params={params} />; break
      case 'equipamentos': corpo = <Equipamentos {...p} />; break
      case 'qualidade': corpo = <Suspense fallback={<Carregando />}><Qualidade {...p} /></Suspense>; break
      case 'diarios': corpo = <Diarios {...p} />; break
      case 'dia': corpo = <Dia {...p} params={params} />; break
      case 'perfil': corpo = <MeuPerfil {...p} onSair={onSair} />; break
      case 'mais': corpo = <><Cabecalho titulo="Mais" /><div className="miolo"><Atalhos itens={ATALHOS_MAIS} goto={goto} /></div></>; break
      default: corpo = <EmConstrucao titulo="Tela não encontrada" texto="" onVoltar={() => goto('diario-hoje')} />
    }
  }

  return (
    <Casca perfil={perfil} menuLateral={MENU_LATERAL} menuInferior={MENU_INFERIOR}
      ativos={ACENDE[screen] ?? []} goto={goto} onSair={onSair} aviso={aviso}>
      <div key={obraId ?? 'sem-obra'}>{corpo}</div>
    </Casca>
  )
}
