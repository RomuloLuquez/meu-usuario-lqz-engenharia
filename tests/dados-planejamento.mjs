// EAP pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
// Confere o que a tela não garante sozinha: obra certa e árvore sem laço.
import {
  definirObraAtual, listarEap, salvarAtividadeDaEap, arquivarAtividadeDaEap, atualizarPercentualDaEap, buscarCalendario, salvarCalendario,
  listarRestricoes, salvarRestricao, resolverRestricao, moverRestricao, excluirRestricao,
} from '../src/lib/dados.js'
import { hojeIso, segundaDaSemana, somarDias } from '../src/lib/formato.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

definirObraAtual(null)
conferir('sem obra escolhida: recusa', (await listarEap()).erro, 'Nenhuma obra escolhida.')

definirObraAtual('o-emlr')
const escola = (await listarEap()).data
conferir('escola vê só a EAP dela', escola.length === 3 && escola.every((x) => x.obra_id === 'o-emlr'), true)
conferir('atividade de outra obra não se edita daqui',
  (await salvarAtividadeDaEap({ id: 'p1', titulo: 'X', inicio: '2026-12-07', fim: '2026-12-07' })).erro, 'Atividade não encontrada nesta obra.')
conferir('nem fica dentro de atividade de outra obra',
  (await salvarAtividadeDaEap({ titulo: 'X', inicio: '2026-12-07', fim: '2026-12-07', pai_id: 'p1' })).erro,
  'A atividade escolhida para ficar dentro não está nesta obra.')
conferir('nem se arquiva daqui', (await arquivarAtividadeDaEap('p1', true)).erro, 'Atividade não encontrada nesta obra.')

definirObraAtual('o-apto302')
const nova = (await salvarAtividadeDaEap({ titulo: ' Teste de pressão ', inicio: '2026-12-09', fim: '2026-12-09', pai_id: 'p2' })).data
conferir('nova subatividade: na obra escolhida, no fim da mãe, Planejada e 0%',
  [nova.obra_id, nova.pai_id, nova.ordem, nova.titulo, nova.situacao, nova.percentual], ['o-apto302', 'p2', 3, 'Teste de pressão', 'Planejada', 0])
conferir('título vazio: recusa', (await salvarAtividadeDaEap({ titulo: '', inicio: '2026-12-07', fim: '2026-12-07' })).erro, 'Escreva o nome da atividade.')
conferir('término antes do início: recusa',
  (await salvarAtividadeDaEap({ titulo: 'A', inicio: '2026-12-10', fim: '2026-12-07' })).erro, 'O término não pode ser antes do início.')
conferir('grupo não fica dentro da própria filha',
  (await salvarAtividadeDaEap({ id: 'p2', titulo: 'Hidráulica', inicio: '2026-12-01', fim: '2026-12-09', pai_id: nova.id })).erro,
  'Uma atividade não pode ficar dentro dela mesma.')
const movida = (await salvarAtividadeDaEap({ id: nova.id, titulo: 'Teste de pressão', inicio: '2026-12-09', fim: '2026-12-10', pai_id: null })).data
conferir('editar e mudar de lugar: vai para o fim da raiz', [movida.pai_id, movida.ordem, movida.fim], [null, 6, '2026-12-10'])
conferir('editar não duplica', (await listarEap()).data.filter((x) => x.titulo === 'Teste de pressão').length, 1)

await arquivarAtividadeDaEap('p3', true)
conferir('arquivar marca, não apaga', (await listarEap()).data.find((x) => x.id === 'p3').arquivada, true)
conferir('não fica dentro de arquivada',
  (await salvarAtividadeDaEap({ titulo: 'B', inicio: '2026-12-07', fim: '2026-12-07', pai_id: 'p3' })).erro,
  'A atividade escolhida para ficar dentro não está nesta obra.')
conferir('nem dentro de filha de arquivada (bug da revisão)',
  (await salvarAtividadeDaEap({ titulo: 'B', inicio: '2026-12-07', fim: '2026-12-07', pai_id: 'p3a' })).erro,
  'A atividade escolhida para ficar dentro não está nesta obra.')
await arquivarAtividadeDaEap('p3', false)
conferir('desarquivar devolve', (await listarEap()).data.find((x) => x.id === 'p3').arquivada, false)

// Avanço e calendário
conferir('avanço de atividade de outra obra: recusa', (await atualizarPercentualDaEap('p6a', '50')).erro, 'Atividade não encontrada nesta obra.')
conferir('avanço de grupo não se digita', (await atualizarPercentualDaEap('p3', '50')).erro, 'O avanço do grupo é calculado pelas subatividades.')
conferir('avanço fora de 0 a 100: recusa', (await atualizarPercentualDaEap('p3a', '150')).erro, 'Digite um número de 0 a 100.')
conferir('avanço salvo', (await atualizarPercentualDaEap('p3a', '75')).data.percentual, 75)
conferir('apartamento sem calendário: padrão', (await buscarCalendario()).data, { dias: [1, 2, 3, 4, 5], feriados: [] })
conferir('calendário sem dia: recusa', (await salvarCalendario({ dias: [], feriados: [] })).erro, 'Marque pelo menos um dia de trabalho.')
await salvarCalendario({ dias: [6, 1, 2, 3, 4, 5, 1], feriados: ['2026-12-24', '2026-12-08', '2026-12-24'] })
conferir('calendário salvo arrumado', (await buscarCalendario()).data, { dias: [1, 2, 3, 4, 5, 6], feriados: ['2026-12-08', '2026-12-24'] })
await salvarCalendario({ dias: [1, 2, 3, 4, 5], feriados: [] })
conferir('salvar de novo não duplica', (await buscarCalendario()).data.dias.length, 5)
definirObraAtual('o-emlr')
conferir('escola tem o calendário dela', (await buscarCalendario()).data.dias, [1, 2, 3, 4, 5, 6])

// Restrições do Lookahead
definirObraAtual(null)
conferir('restrições sem obra: recusa', (await listarRestricoes()).erro, 'Nenhuma obra escolhida.')
definirObraAtual('o-emlr')
conferir('escola vê só as restrições dela', (await listarRestricoes()).data.map((r) => r.id), ['r5'])
conferir('restrição de outra obra não se resolve daqui', (await resolverRestricao('r1', true)).erro, 'Restrição não encontrada nesta obra.')
conferir('nem se move', (await moverRestricao('r1', 1)).erro, 'Restrição não encontrada nesta obra.')
conferir('nem se exclui', (await excluirRestricao('r1')).erro, 'Restrição não encontrada nesta obra.')
const dados = { descricao: 'Andaime', tipo: 'Equipamento', prazo: hojeIso(), responsavel: 'Ana' }
conferir('nem se pendura em atividade de outra obra', (await salvarRestricao({ ...dados, atividade_id: 'p2b' })).erro, 'A atividade escolhida não está ativa nesta obra.')
definirObraAtual('o-apto302')
conferir('sem tipo: recusa', (await salvarRestricao({ ...dados, atividade_id: 'p2b', tipo: '' })).erro, 'Escolha o tipo.')
const r = (await salvarRestricao({ ...dados, atividade_id: 'p3b', descricao: ' Andaime ' })).data
const semanaP3b = (await listarEap()).data.find((a) => a.id === 'p3b').inicio
conferir('nova: na obra, aberta, na semana da atividade, texto limpo',
  [r.obra_id, r.resolvida, r.semana_inicio, r.descricao], ['o-apto302', false, segundaDaSemana(semanaP3b), 'Andaime'])
const editada = (await salvarRestricao({ ...dados, id: r.id, atividade_id: 'p3b', descricao: 'Andaime alto' })).data
conferir('editar não muda a semana nem duplica',
  [editada.semana_inicio, (await listarRestricoes()).data.filter((x) => x.descricao.startsWith('Andaime')).length], [r.semana_inicio, 1])
conferir('mover para a próxima semana', (await moverRestricao(r.id, 1)).data.semana_inicio, somarDias(r.semana_inicio, 7))
conferir('e voltar', (await moverRestricao(r.id, -1)).data.semana_inicio, r.semana_inicio)
conferir('não volta para antes desta semana', (await moverRestricao('r2', -1)).erro, 'A restrição já está na semana atual.')
conferir('resolver e reabrir', [(await resolverRestricao(r.id, true)).data.resolvida, (await resolverRestricao(r.id, false)).data.resolvida], [true, false])
const estaSemana = segundaDaSemana(hojeIso())
conferir('mover a que veio de semana passada (r6): → vai para a próxima semana',
  (await moverRestricao('r6', 1)).data.semana_inicio, somarDias(estaSemana, 7))
await moverRestricao('r6', -1)
const r6 = (await resolverRestricao('r6', true)).data
conferir('resolver a que veio de semana passada: fica nesta semana (dá para reabrir)', [r6.resolvida, r6.semana_inicio], [true, estaSemana])
conferir('excluir tira da lista', [(await excluirRestricao(r.id)).erro, (await listarRestricoes()).data.some((x) => x.id === r.id)], [null, false])

console.log(`${ok}/${tot} — dados-planejamento`)
if (ok !== tot) process.exit(1)
