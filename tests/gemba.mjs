// Regras do Gemba Walk (src/lib/gemba.js). Node puro.
import {
  observacaoVencida, rankingDeDesperdicios, filtrarObservacoes, colunasDoGemba, responsaveisDoGemba,
  errosDaObservacao, motivoParaNaoSalvarObservacao, motivoParaNaoMoverObservacao,
} from '../src/lib/gemba.js'
import { TIPOS_DESPERDICIO } from '../src/lib/situacoes.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const HOJE = '2026-12-09' // quarta-feira; semana de 07/12 a 13/12
const obs = (id, situacao, prazo, desperdicios, extra = {}) => ({
  id, situacao, prazo, desperdicios, local: 'Pátio', descricao: '', responsavel: 'Josué', data: '2026-12-01', ...extra,
})

conferir('os 7 tipos, texto exato', TIPOS_DESPERDICIO,
  ['Retrabalho', 'Espera', 'Transporte', 'Movimentação', 'Estoque', 'Superprodução', 'Processo desnecessário'])

// Vencida
conferir('prazo ontem e pendente: vencida', observacaoVencida(obs('a', 'Pendente', '2026-12-08', []), HOJE), true)
conferir('prazo hoje: não venceu', observacaoVencida(obs('a', 'Pendente', HOJE, []), HOJE), false)
conferir('sem prazo nunca vence', observacaoVencida(obs('a', 'Pendente', null, []), HOJE), false)
conferir('resolvida nunca vence', observacaoVencida(obs('a', 'Resolvido', '2026-11-01', []), HOJE), false)

// Ranking
const lista = [
  obs('o1', 'Pendente', '2026-12-08', ['Espera', 'Retrabalho'], { descricao: 'Pedreiro parado esperando argamassa', responsavel: 'Camila' }),
  obs('o2', 'Em andamento', HOJE, ['Transporte'], { local: 'Portão', descricao: 'Areia descarregada longe' }),
  obs('o3', 'Pendente', null, ['Espera'], { descricao: 'Fila na betoneira' }),
  obs('o4', 'Resolvido', '2026-12-02', ['Retrabalho', 'Espera'], { descricao: 'Reboco refeito' }),
  obs('o5', 'Pendente', '2026-12-12', ['Estoque'], { local: 'Almoxarifado', descricao: 'Cimento empedrando', causa_raiz: 'Compra antecipada' }),
]
conferir('ranking do maior para o menor; empate na ordem da lista', rankingDeDesperdicios(lista), [
  { tipo: 'Espera', quantidade: 3 }, { tipo: 'Retrabalho', quantidade: 2 },
  { tipo: 'Transporte', quantidade: 1 }, { tipo: 'Estoque', quantidade: 1 },
])
conferir('tipo repetido na mesma observação conta uma vez', rankingDeDesperdicios([obs('x', 'Pendente', null, ['Espera', 'Espera'])]),
  [{ tipo: 'Espera', quantidade: 1 }])
conferir('tipo fora da lista não entra', rankingDeDesperdicios([obs('x', 'Pendente', null, ['Preguiça'])]), [])
conferir('lista vazia: ranking vazio', rankingDeDesperdicios([]), [])

// Filtros
const ids = (l) => l.map((o) => o.id)
conferir('por tipo', ids(filtrarObservacoes(lista, { tipo: 'Retrabalho' }, HOJE)), ['o1', 'o4'])
conferir('vencidos', ids(filtrarObservacoes(lista, { prazo: 'Vencidos' }, HOJE)), ['o1'])
conferir('hoje', ids(filtrarObservacoes(lista, { prazo: 'Hoje' }, HOJE)), ['o2'])
conferir('esta semana (seg 07 a dom 13)', ids(filtrarObservacoes(lista, { prazo: 'Esta semana' }, HOJE)), ['o1', 'o2', 'o5'])
conferir('sem prazo', ids(filtrarObservacoes(lista, { prazo: 'Sem prazo' }, HOJE)), ['o3'])
conferir('busca sem acento acha causa raiz', ids(filtrarObservacoes(lista, { busca: 'COMPRA antecipada' }, HOJE)), ['o5'])
conferir('busca acha o tipo', ids(filtrarObservacoes(lista, { busca: 'transporte' }, HOJE)), ['o2'])
conferir('busca acha o local', ids(filtrarObservacoes(lista, { busca: 'portao' }, HOJE)), ['o2'])
conferir('filtros juntos', ids(filtrarObservacoes(lista, { tipo: 'Espera', prazo: 'Vencidos' }, HOJE)), ['o1'])

// Colunas
const cols = colunasDoGemba(lista, HOJE)
conferir('três colunas na ordem', cols.map((c) => c.situacao), ['Pendente', 'Em andamento', 'Resolvido'])
conferir('pendentes: vencida, depois prazo, sem prazo por último', ids(cols[0].itens), ['o1', 'o5', 'o3'])
conferir('cada observação numa coluna só', cols.reduce((s, c) => s + c.itens.length, 0), lista.length)
conferir('responsáveis sem repetir, em ordem', responsaveisDoGemba(lista), ['Camila', 'Josué'])

// Formulário
const bom = { local: 'Pátio', descricao: 'Pedreiro esperando', desperdicios: ['Espera'], responsavel: 'Josué', data: HOJE, prazo: '' }
conferir('completo: sem erro', errosDaObservacao(bom), {})
conferir('vazio: avisa os obrigatórios', Object.keys(errosDaObservacao({ desperdicios: [] })),
  ['local', 'descricao', 'desperdicios', 'responsavel', 'data'])
conferir('sem tipo', motivoParaNaoSalvarObservacao({ ...bom, desperdicios: [] }), 'Escolha pelo menos um tipo de desperdício.')
conferir('tipo inventado', motivoParaNaoSalvarObservacao({ ...bom, desperdicios: ['Bagunça'] }), 'Tipo de desperdício fora da lista.')
conferir('prazo é opcional', motivoParaNaoSalvarObservacao({ ...bom, prazo: null }), null)
conferir('prazo antes da observação', motivoParaNaoSalvarObservacao({ ...bom, prazo: '2026-12-01' }), 'O prazo não pode ser antes da observação.')
conferir('só espaço não vale', motivoParaNaoSalvarObservacao({ ...bom, local: '   ' }), 'Diga onde foi visto (ex.: Pátio, frente da escola).')

// Mover
conferir('anda para frente', motivoParaNaoMoverObservacao(lista[0], 'Em andamento'), null)
conferir('pode voltar', motivoParaNaoMoverObservacao(lista[3], 'Pendente'), null)
conferir('para onde já está: recusa', motivoParaNaoMoverObservacao(lista[0], 'Pendente'), 'Ela já está em "Pendente".')
conferir('situação inventada', motivoParaNaoMoverObservacao(lista[0], 'Parada'), 'Situação fora da lista.')
conferir('não achou', motivoParaNaoMoverObservacao(undefined, 'Resolvido'), 'Observação não encontrada nesta obra.')

console.log(`${ok}/${tot} — gemba`)
process.exit(ok === tot ? 0 : 1)
