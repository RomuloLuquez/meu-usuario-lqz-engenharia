// Regras da FVS (src/lib/fvs.js). Node puro.
import {
  numerarItens, proximoCodigoDeModelo, errosDoModelo, limparGrupos, progressoDaVistoria, conformidadeGeral,
  errosDaNovaVistoria, motivoParaNaoResponder, motivoParaNaoFinalizar, proximoCodigoDeNC, errosDaNC,
  passosDaNC, motivoParaNaoMoverNC, textoDaTimeline, diasEmAberto, ordenarNCs, contadoresDaFvs, modeloMudou,
} from '../src/lib/fvs.js'
import { momentoLocal, dataHoraCurta } from '../src/lib/formato.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const grupos = [
  { nome: 'Pré-execução', itens: [{ id: 'a', titulo: 'Base limpa' }, { id: 'b', titulo: 'Cantos' }] },
  { nome: 'Vazio', itens: [] },
  { nome: 'Execução', itens: [{ id: 'c', titulo: 'Demãos' }, { id: 'd', titulo: 'Tela' }, { id: 'e', titulo: 'Subida' }] },
]

// Numeração
conferir('numera por grupo e pula grupo vazio', numerarItens(grupos).map((i) => i.numero), ['1.1', '1.2', '2.1', '2.2', '2.3'])
conferir('próximo código de modelo', proximoCodigoDeModelo([{ codigo: 'FVS-01' }, { codigo: 'FVS-07' }]), 'FVS-08')
conferir('primeiro código de modelo', proximoCodigoDeModelo([]), 'FVS-01')

// Modelo
conferir('modelo completo: sem erro', errosDoModelo({ nome: 'X', categoria: 'Acabamento', grupos }), {})
conferir('modelo sem item', errosDoModelo({ nome: 'X', categoria: 'Acabamento', grupos: [{ nome: 'G', itens: [] }] }).grupos, 'O modelo precisa de pelo menos um item para verificar.')
conferir('item sem texto', errosDoModelo({ nome: 'X', categoria: 'Acabamento', grupos: [{ nome: 'G', itens: [{ titulo: ' ' }] }] }).grupos, 'Há item sem texto: escreva ou remova.')
conferir('categoria fora da lista', errosDoModelo({ nome: 'X', categoria: 'Pintura', grupos }).categoria, 'Escolha a categoria.')
conferir('limpar tira grupo vazio e espaço', limparGrupos([{ nome: ' G ', itens: [{ id: 'a', titulo: ' t ' }] }, { nome: 'V', itens: [] }]), [{ nome: 'G', itens: [{ id: 'a', titulo: 't' }] }])

const base = { nome: 'X', categoria: 'Acabamento', grupos }
conferir('salvar igual: não mudou', modeloMudou(base, { ...base, nome: ' X ', grupos: structuredClone(grupos) }), false)
conferir('texto de item mudou', modeloMudou(base, { ...base, grupos: [{ nome: 'Pré-execução', itens: [{ id: 'a', titulo: 'Outro' }] }] }), true)
conferir('categoria mudou', modeloMudou(base, { ...base, categoria: 'Estrutura' }), true)

// Progresso e conformidade
conferir('vistoria em branco', progressoDaVistoria(grupos, {}), { total: 5, ok: 0, nc: 0, na: 0, verificados: 0, pendentes: 5, conformidade: null })
conferir('2 OK, 1 NC, 1 N.A.: 67% (N.A. fora da conta)', progressoDaVistoria(grupos, { a: 'OK', b: 'OK', c: 'NC', d: 'N.A.' }),
  { total: 5, ok: 2, nc: 1, na: 1, verificados: 4, pendentes: 1, conformidade: 67 })
conferir('só N.A.: conformidade ainda não existe', progressoDaVistoria(grupos, { a: 'N.A.' }).conformidade, null)
conferir('resposta de item que não está no modelo não conta', progressoDaVistoria(grupos, { z: 'OK' }).verificados, 0)
const v1 = { grupos, respostas: { a: 'OK', b: 'OK', c: 'OK', d: 'OK', e: 'NC' }, situacao: 'Concluída' } // 4/5
const v2 = { grupos: [{ nome: 'G', itens: [{ id: 'x' }] }], respostas: { x: 'NC' }, situacao: 'Em andamento' } // 0/1
conferir('geral soma itens, não faz média de %', conformidadeGeral([v1, v2]), 67) // 4/6, e não (80+0)/2
conferir('geral sem vistoria', conformidadeGeral([]), null)

// Nova vistoria
conferir('nova vistoria: campos obrigatórios', Object.keys(errosDaNovaVistoria({ modelo_id: '', ambiente: ' ', data: '' })), ['modelo_id', 'ambiente', 'data'])

// Responder
const aberta = { grupos, respostas: {}, situacao: 'Em andamento' }
conferir('OK pode', motivoParaNaoResponder(aberta, 'a', 'OK'), null)
conferir('NC pelo botão simples: não (pede o painel)', motivoParaNaoResponder(aberta, 'a', 'NC'), 'Para marcar NC, descreva a não conformidade.')
conferir('item com NC não troca para OK', motivoParaNaoResponder(aberta, 'c', 'OK', [{ item_id: 'c', codigo: 'NC-004' }]), 'Este item tem a NC-004. Trate pela lista de não conformidades.')
conferir('concluída fica travada', motivoParaNaoResponder({ ...aberta, situacao: 'Concluída' }, 'a', 'OK'), 'Vistoria concluída: não muda mais.')
conferir('item de outro modelo', motivoParaNaoResponder(aberta, 'zz', 'OK'), 'Item não pertence a esta vistoria.')

// Finalizar
conferir('finalizar com pendente: não', motivoParaNaoFinalizar({ ...aberta, respostas: { a: 'OK' } }), 'Faltam 4 itens para verificar.')
conferir('finalizar faltando um', motivoParaNaoFinalizar({ ...aberta, respostas: { a: 'OK', b: 'OK', c: 'OK', d: 'N.A.' } }), 'Falta 1 item para verificar.')
conferir('finalizar tudo respondido: pode', motivoParaNaoFinalizar({ ...aberta, respostas: v1.respostas }), null)
conferir('finalizar duas vezes: não', motivoParaNaoFinalizar(v1), 'Esta vistoria já foi concluída.')

// NC
conferir('próximo código de NC', proximoCodigoDeNC([{ codigo: 'NC-001' }, { codigo: 'NC-009' }]), 'NC-010')
conferir('primeira NC', proximoCodigoDeNC([]), 'NC-001')
conferir('NC: obrigatórios', Object.keys(errosDaNC({ descricao: '', severidade: 'Gravíssima', responsavel: '' })), ['descricao', 'severidade', 'responsavel'])
conferir('botões de Corrigida', passosDaNC('Corrigida').map((p) => p.rotulo), ['Aprovar e fechar', 'Reprovar'])
conferir('fechada não tem botão', passosDaNC('Fechada'), [])
const nc = { situacao: 'Aberta', responsavel: 'Hidráulica Gota', data_abertura: '2026-12-01', data_fechamento: null }
conferir('Aberta → Encaminhada: pode', motivoParaNaoMoverNC(nc, 'Encaminhada'), null)
conferir('Aberta → Fechada: não pula', motivoParaNaoMoverNC(nc, 'Fechada'), 'De "Aberta" não dá para ir para "Fechada".')
conferir('reprovar sem motivo: não', motivoParaNaoMoverNC({ ...nc, situacao: 'Corrigida' }, 'Encaminhada', { motivo: ' ' }), 'Diga por que a correção foi reprovada.')
conferir('reprovar com motivo: pode', motivoParaNaoMoverNC({ ...nc, situacao: 'Corrigida' }, 'Encaminhada', { motivo: 'ainda vaza' }), null)
conferir('fechada não anda', motivoParaNaoMoverNC({ ...nc, situacao: 'Fechada' }, 'Encaminhada'), 'Esta não conformidade já foi fechada.')
conferir('timeline: encaminhada', textoDaTimeline(nc, 'Encaminhada'), 'Encaminhada a Hidráulica Gota')
conferir('timeline: reprovada', textoDaTimeline({ ...nc, situacao: 'Corrigida' }, 'Encaminhada', { motivo: ' ainda vaza ' }), 'Reprovada: ainda vaza. Volta para correção')
conferir('dias em aberto até hoje', diasEmAberto(nc, '2026-12-09'), 8)
conferir('dias em aberto param no fechamento', diasEmAberto({ ...nc, data_fechamento: '2026-12-04' }, '2026-12-09'), 3)

const lista = [
  { codigo: 'NC-001', situacao: 'Fechada', severidade: 'Alta', data_abertura: '2026-11-01' },
  { codigo: 'NC-002', situacao: 'Aberta', severidade: 'Baixa', data_abertura: '2026-11-02' },
  { codigo: 'NC-003', situacao: 'Corrigida', severidade: 'Alta', data_abertura: '2026-11-05' },
  { codigo: 'NC-004', situacao: 'Encaminhada', severidade: 'Alta', data_abertura: '2026-11-03' },
]
conferir('ordem: abertas, Alta primeiro, mais antiga primeiro', ordenarNCs(lista).map((n) => n.codigo), ['NC-004', 'NC-003', 'NC-002', 'NC-001'])
conferir('contadores da aba', contadoresDaFvs([v1, v2], lista), { conformidade: 67, ncsAbertas: 3, concluidas: 1, emAndamento: 1 })

// Data e hora local
conferir('momento local sem UTC', momentoLocal(new Date(2026, 11, 8, 23, 50)), '2026-12-08T23:50')
conferir('data e hora curta', dataHoraCurta('2026-05-24T14:18'), '24/05 14:18')

console.log(`${ok}/${tot} — fvs`)
process.exit(ok === tot ? 0 : 1)
