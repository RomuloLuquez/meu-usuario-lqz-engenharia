// Casca do Gestor: vê tudo, de todas as obras — uma obra por vez.
import { lazy, Suspense } from 'react'
import { ObraProvider, useObra } from '../lib/ObraContext'
import { Casca, Carregando, Vazio, EmConstrucao, Atalhos, Cabecalho, useAviso } from '../components'
import { useRota } from './useRota'
// Qualidade chega num pacote à parte, só quando é aberta: o app inicial fica leve.
const Qualidade = lazy(() => import('../screens/qualidade').then((m) => ({ default: m.Qualidade })))
const Relatorios = lazy(() => import('../screens/relatorios').then((m) => ({ default: m.Relatorios })))
import { Painel } from '../screens/painel'
import { Conciliacao } from '../screens/conciliacao'
import { NovoPagamento } from '../screens/novo-pagamento'
import { NovaNota } from '../screens/nova-nota'
import { Pagamentos, Pagamento } from '../screens/pagamentos'
import { Notas, Nota } from '../screens/notas'
import { Obras } from '../screens/obras'
import { Obra } from '../screens/obra'
import { Comparativo } from '../screens/comparativo'
import { DiarioDeHoje } from '../screens/diario-hoje'
import { Diarios, Dia } from '../screens/diarios'
import { Planejamento } from '../screens/planejamento'
import { Equipamentos } from '../screens/equipamentos'
import { Materiais } from '../screens/materiais'
import { Empreiteiros, FichaEmpreiteiro } from '../screens/empreiteiros'
import { Servicos } from '../screens/servicos'
import { Medicao } from '../screens/medicao'
import { Fornecedores } from '../screens/fornecedores'
import { Usuarios } from '../screens/usuarios'
import { MeuPerfil } from '../screens/perfil'

const MENU_LATERAL = [
  { itens: [
    { tela: 'painel', rotulo: 'Painel do dia', icone: 'painel' },
    { tela: 'conciliacao', rotulo: 'Conciliação', icone: 'concilia' },
    { tela: 'obras', rotulo: 'Obras', icone: 'obras' },
    { tela: 'comparativo', rotulo: 'Comparativo', icone: 'comparar' },
    { tela: 'relatorios', rotulo: 'Relatórios', icone: 'grafico' },
  ] },
  { grupo: 'Campo', itens: [
    { tela: 'diarios', rotulo: 'Diário', icone: 'diario' },
    { tela: 'planejamento', rotulo: 'Planejamento', icone: 'semana' },
    { tela: 'equipamentos', rotulo: 'Equipamentos', icone: 'equip' },
    { tela: 'materiais', rotulo: 'Materiais', icone: 'material' },
    { tela: 'qualidade', rotulo: 'Qualidade', icone: 'qualidade' },
  ] },
  { grupo: 'Financeiro', itens: [
    { tela: 'pagamentos', rotulo: 'Pagamentos', icone: 'pagamento' },
    { tela: 'notas', rotulo: 'Notas fiscais', icone: 'nota' },
    { tela: 'empreiteiros', rotulo: 'Empreiteiros', icone: 'ferramenta' },
    { tela: 'fornecedores', rotulo: 'Fornecedores', icone: 'fornecedor' },
  ] },
  { grupo: 'Conta', itens: [
    { tela: 'usuarios', rotulo: 'Usuários', icone: 'usuarios' },
    { tela: 'perfil', rotulo: 'Meu perfil', icone: 'perfil' },
  ] },
]

const MENU_INFERIOR = [
  { tela: 'painel', rotulo: 'Painel', icone: 'painel' },
  { tela: 'conciliacao', rotulo: 'Conciliação', icone: 'concilia' },
  { tela: 'obras', rotulo: 'Obras', icone: 'obras' },
  { tela: 'campo', rotulo: 'Campo', icone: 'campo' },
  { tela: 'mais', rotulo: 'Mais', icone: 'mais' },
]

const ATALHOS_CAMPO = [
  { tela: 'diario-hoje', rotulo: 'Diário de hoje', texto: 'Lançar ou ver o dia', icone: 'hoje' },
  { tela: 'diarios', rotulo: 'Diários anteriores', texto: 'Todos os dias da obra', icone: 'diario' },
  { tela: 'planejamento', rotulo: 'Planejamento', texto: 'EAP, cronograma e semana', icone: 'semana' },
  { tela: 'equipamentos', rotulo: 'Equipamentos', texto: 'O que está na obra', icone: 'equip' },
  { tela: 'materiais', rotulo: 'Materiais', texto: 'Pedidos, do pedido à frente de serviço', icone: 'material' },
  { tela: 'qualidade', rotulo: 'Qualidade', texto: 'Pendências, FVS e Gemba Walk', icone: 'qualidade' },
]
const ATALHOS_MAIS = [
  { tela: 'pagamentos', rotulo: 'Pagamentos', texto: 'Comprovantes lançados', icone: 'pagamento' },
  { tela: 'notas', rotulo: 'Notas fiscais', texto: 'Notas recebidas', icone: 'nota' },
  { tela: 'empreiteiros', rotulo: 'Empreiteiros', texto: 'Contratos e medições', icone: 'ferramenta' },
  { tela: 'fornecedores', rotulo: 'Fornecedores', texto: 'Cadastro de todas as obras', icone: 'fornecedor' },
  { tela: 'comparativo', rotulo: 'Comparativo das obras', texto: 'As obras lado a lado', icone: 'comparar' },
  { tela: 'relatorios', rotulo: 'Relatórios', texto: 'Os números da obra em gráficos', icone: 'grafico' },
  { tela: 'usuarios', rotulo: 'Usuários', texto: 'Quem entra e em qual obra', icone: 'usuarios' },
  { tela: 'perfil', rotulo: 'Meu perfil', texto: 'Senha e saída', icone: 'perfil' },
]

// Trocou de obra numa tela de detalhe? Volta para a lista dela.
const PAIS = { pagamento: 'pagamentos', nota: 'notas', dia: 'diarios', medicao: 'obra', servicos: 'obra', empreiteiro: 'empreiteiros' }

// Qual item do menu acende em cada tela: [menu lateral, barra inferior].
const ACENDE = {
  painel: ['painel', 'painel'], conciliacao: ['conciliacao', 'conciliacao'],
  'novo-pagamento': ['conciliacao', 'conciliacao'], 'nova-nota': ['conciliacao', 'conciliacao'],
  obras: ['obras', 'obras'], obra: ['obras', 'obras'], servicos: ['obras', 'obras'], medicao: ['obras', 'obras'],
  campo: ['', 'campo'], 'diario-hoje': ['diarios', 'campo'], diarios: ['diarios', 'campo'], dia: ['diarios', 'campo'],
  planejamento: ['planejamento', 'campo'], equipamentos: ['equipamentos', 'campo'], materiais: ['materiais', 'campo'],
  qualidade: ['qualidade', 'campo'],
  pagamentos: ['pagamentos', 'mais'], pagamento: ['pagamentos', 'mais'], notas: ['notas', 'mais'], nota: ['notas', 'mais'],
  empreiteiros: ['empreiteiros', 'mais'], empreiteiro: ['empreiteiros', 'mais'], fornecedores: ['fornecedores', 'mais'], comparativo: ['comparativo', 'mais'], relatorios: ['relatorios', 'mais'], usuarios: ['usuarios', 'mais'],
  perfil: ['perfil', 'mais'], mais: ['', 'mais'],
}

export default function AppGestor({ perfil, onSair }) {
  return <ObraProvider perfil={perfil}><Shell perfil={perfil} onSair={onSair} /></ObraProvider>
}

function Shell({ perfil, onSair }) {
  const { obraId, carregando } = useObra()
  const [rota, goto] = useRota('painel', PAIS)
  const [aviso, avisar] = useAviso()
  const { screen, params } = rota
  const p = { goto, avisar, perfil }

  let corpo
  if (carregando) corpo = <Carregando />
  else if (!obraId && !['usuarios', 'perfil', 'fornecedores'].includes(screen)) {
    corpo = <div className="miolo"><Vazio titulo="Nenhuma obra cadastrada" texto="Comece criando a primeira obra." /></div>
  } else {
    switch (screen) {
      case 'painel': corpo = <Painel {...p} />; break
      case 'conciliacao': corpo = <Conciliacao {...p} />; break
      case 'novo-pagamento': corpo = <NovoPagamento {...p} />; break
      case 'nova-nota': corpo = <NovaNota {...p} />; break
      case 'pagamentos': corpo = <Pagamentos {...p} />; break
      case 'pagamento': corpo = <Pagamento {...p} id={params.id} />; break
      case 'notas': corpo = <Notas {...p} />; break
      case 'nota': corpo = <Nota {...p} id={params.id} />; break
      case 'obras': corpo = <Obras {...p} />; break
      case 'obra': corpo = <Obra {...p} aba={params.aba} />; break
      case 'comparativo': corpo = <Comparativo {...p} />; break
      case 'relatorios': corpo = <Suspense fallback={<Carregando />}><Relatorios {...p} /></Suspense>; break
      case 'diario-hoje': corpo = <DiarioDeHoje {...p} />; break
      case 'diarios': corpo = <Diarios {...p} />; break
      case 'dia': corpo = <Dia {...p} params={params} />; break
      case 'planejamento': corpo = <Planejamento {...p} params={params} />; break
      case 'equipamentos': corpo = <Equipamentos {...p} />; break
      case 'materiais': corpo = <Materiais {...p} />; break
      case 'qualidade': corpo = <Suspense fallback={<Carregando />}><Qualidade {...p} /></Suspense>; break
      case 'empreiteiros': corpo = <Empreiteiros {...p} />; break
      case 'empreiteiro': corpo = <FichaEmpreiteiro {...p} params={params} />; break
      case 'servicos': corpo = <Servicos {...p} />; break
      case 'medicao': corpo = <Medicao {...p} />; break
      case 'fornecedores': corpo = <Fornecedores {...p} />; break
      case 'usuarios': corpo = <Usuarios {...p} />; break
      case 'perfil': corpo = <MeuPerfil {...p} onSair={onSair} />; break
      case 'campo': corpo = <><Cabecalho titulo="Campo" /><div className="miolo"><Atalhos itens={ATALHOS_CAMPO} goto={goto} /></div></>; break
      case 'mais': corpo = <><Cabecalho titulo="Mais" /><div className="miolo"><Atalhos itens={ATALHOS_MAIS} goto={goto} /></div></>; break
      default: corpo = <EmConstrucao titulo="Tela não encontrada" texto="" onVoltar={() => goto('painel')} />
    }
  }

  return (
    <Casca perfil={perfil} menuLateral={MENU_LATERAL} menuInferior={MENU_INFERIOR}
      ativos={ACENDE[screen] ?? []} goto={goto} onSair={onSair} aviso={aviso}>
      {/* key: trocar de obra remonta a tela inteira — nada da obra anterior sobra. */}
      <div key={obraId ?? 'sem-obra'}>{corpo}</div>
    </Casca>
  )
}
