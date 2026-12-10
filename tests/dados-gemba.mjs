// Gemba Walk pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
import {
  definirObraAtual, listarObservacoesGemba, criarObservacaoGemba, moverObservacaoGemba, excluirObservacaoGemba,
} from '../src/lib/dados.js'
import { hojeIso } from '../src/lib/formato.js'
import { TIPOS_DESPERDICIO } from '../src/lib/situacoes.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const HOJE = hojeIso()

definirObraAtual(null)
conferir('sem obra escolhida: recusa', (await listarObservacoesGemba()).erro, 'Nenhuma obra escolhida.')
conferir('sem obra não cria', (await criarObservacaoGemba({})).erro, 'Nenhuma obra escolhida.')

definirObraAtual('o-emlr')
const escola = (await listarObservacoesGemba()).data
conferir('escola vê só as 7 dela', escola.length === 7 && escola.every((o) => o.obra_id === 'o-emlr'), true)
conferir('o mock da escola cobre os 7 tipos', TIPOS_DESPERDICIO.every((t) => escola.some((o) => o.desperdicios.includes(t))), true)
conferir('vem com o nome de quem observou', escola.find((o) => o.id === 'gw1').observado_por, 'Ricardo Alves')
conferir('observação do apartamento não se move daqui', (await moverObservacaoGemba('gw8', 'Resolvido')).erro, 'Observação não encontrada nesta obra.')
conferir('nem se exclui daqui', (await excluirObservacaoGemba('gw8')).erro, 'Observação não encontrada nesta obra.')

const base = { local: '  Pátio ', descricao: 'Fila na serra', desperdicios: ['Espera', 'Espera'], responsavel: 'Josué Pereira', data: HOJE, prazo: '', causa_raiz: ' ', acao: 'Segunda serra' }
conferir('recusa sem tipo', (await criarObservacaoGemba({ ...base, desperdicios: [] }, 'u-josue')).erro, 'Escolha pelo menos um tipo de desperdício.')
const nova = (await criarObservacaoGemba(base, 'u-josue')).data
conferir('cria em Pendente, na obra certa, com texto limpo', [nova.situacao, nova.obra_id, nova.local, nova.causa_raiz, nova.prazo], ['Pendente', 'o-emlr', 'Pátio', null, null])
conferir('tipo repetido grava uma vez', nova.desperdicios, ['Espera'])
conferir('guarda quem observou', nova.observado_por, 'Josué Pereira')

const resolvida = (await moverObservacaoGemba(nova.id, 'Resolvido')).data
conferir('pode pular direto para Resolvido, com a data de hoje', [resolvida.situacao, resolvida.data_resolucao], ['Resolvido', HOJE])
const voltou = (await moverObservacaoGemba(nova.id, 'Em andamento')).data
conferir('voltar de Resolvido apaga a data', [voltou.situacao, voltou.data_resolucao], ['Em andamento', null])
conferir('mover para onde já está: recusa', (await moverObservacaoGemba(nova.id, 'Em andamento')).erro, 'Ela já está em "Em andamento".')

conferir('exclui', (await excluirObservacaoGemba(nova.id)).data, true)
conferir('a escola volta a ter 7', (await listarObservacoesGemba()).data.length, 7)

definirObraAtual('o-apto302')
const apto = (await listarObservacoesGemba()).data
conferir('apartamento vê só a dele', apto.map((o) => o.id), ['gw8'])

console.log(`${ok}/${tot} — dados do gemba`)
process.exit(ok === tot ? 0 : 1)
