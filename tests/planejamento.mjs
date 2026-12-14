// Regras do Planejamento (src/lib/planejamento.js). Node puro.
import {
  feriadosNacionais, ehDiaUtil, diasUteis, textoDiasUteis, dataValida, montarArvore, descendentes, paisPossiveis, filhasAtivas,
  proximaOrdem, errosDaAtividade, motivoParaNaoSalvarAtividade,
  textoDosDias, errosDoCalendario, arrumarFeriados, previstoHoje, comAvanco, avancoGeral, lerPercentual, escalaDoCronograma,
  semanasDoLookahead, semanaDaRestricao, podeVoltarSemana, semanaAoMover, semanaAtualDaRestricao, quadroDeRestricoes, responsaveisDasRestricoes, errosDaRestricao,
  motivoParaNaoPendurar, mensagemDoPlanejamento,
} from '../src/lib/planejamento.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

// Feriados e dias úteis
const f27 = feriadosNacionais(2027)
conferir('Carnaval 2027 (8 e 9/02) e Sexta-feira Santa (26/03)', ['2027-02-08', '2027-02-09', '2027-03-26'].every((d) => f27.includes(d)), true)
conferir('Carnaval 2026 (16 e 17/02)', ['2026-02-16', '2026-02-17'].every((d) => feriadosNacionais(2026).includes(d)), true)
conferir('Consciência Negra é feriado', f27.includes('2027-11-20'), true)
conferir('segunda comum é dia útil', ehDiaUtil('2026-12-07'), true)
conferir('sábado não é', ehDiaUtil('2026-12-12'), false)
conferir('Natal não é', ehDiaUtil('2026-12-25'), false)
conferir('sábado vira útil se a obra trabalha sábado', ehDiaUtil('2026-12-12', { dias: [1, 2, 3, 4, 5, 6] }), true)
conferir('feriado da obra soma aos nacionais', [ehDiaUtil('2026-12-08', { feriados: ['2026-12-08'] }), ehDiaUtil('2026-12-25', { feriados: ['2026-12-08'] })], [false, false])
conferir('semana cheia: 5 dias úteis', diasUteis('2026-12-07', '2026-12-13'), 5)
conferir('mesmo dia útil: 1', diasUteis('2026-12-07', '2026-12-07'), 1)
conferir('semana do Natal: 4', diasUteis('2026-12-21', '2026-12-27'), 4)
conferir('a obra de exemplo da planilha: 81 dias úteis', diasUteis('2027-01-04', '2027-04-30'), 81)
conferir('fim antes do início: 0', diasUteis('2026-12-10', '2026-12-07'), 0)
conferir('data inválida: 0', diasUteis('2026-02-30', '2026-03-05'), 0)
conferir('singular e plural', [textoDiasUteis(1), textoDiasUteis(0), textoDiasUteis(5)], ['1 dia útil', '0 dias úteis', '5 dias úteis'])
conferir('31/02 não é data', dataValida('2026-02-31'), false)
conferir('texto não é data', dataValida('amanhã'), false)

// Árvore e código automático
const L = [
  { id: 'b', pai_id: null, ordem: 2, titulo: 'Hidráulica', arquivada: false },
  { id: 'a', pai_id: null, ordem: 1, titulo: 'Demolição', arquivada: false },
  { id: 'a2', pai_id: 'a', ordem: 2, titulo: 'Entulho', arquivada: false },
  { id: 'a1', pai_id: 'a', ordem: 1, titulo: 'Piso', arquivada: false },
  { id: 'a1x', pai_id: 'a1', ordem: 1, titulo: 'Cozinha', arquivada: false },
  { id: 'c', pai_id: null, ordem: 3, titulo: 'Elétrica', arquivada: true },
  { id: 'c1', pai_id: 'c', ordem: 1, titulo: 'Fiação', arquivada: false },
  { id: 'd', pai_id: null, ordem: 4, titulo: 'Pintura', arquivada: false },
  { id: 'o', pai_id: 'sumiu', ordem: 5, titulo: 'Órfã', arquivada: false },
]
const arv = montarArvore(L)
conferir('ordem de leitura e códigos', arv.map((x) => `${x.codigo} ${x.titulo}`),
  ['1 Demolição', '1.1 Piso', '1.1.1 Cozinha', '1.2 Entulho', '2 Hidráulica', '3 Pintura', '4 Órfã'])
conferir('nível', arv.map((x) => x.nivel), [0, 1, 2, 1, 0, 0, 0])
conferir('sabe quem tem filhos', arv.filter((x) => x.temFilhos).map((x) => x.id), ['a', 'a1'])
conferir('arquivada e filhas somem, e não furam a numeração', arv.some((x) => x.id === 'c' || x.id === 'c1'), false)
const comArq = montarArvore(L, { mostrarArquivadas: true })
conferir('mostrando arquivadas: aparecem sem código, filha junto',
  comArq.filter((x) => x.arquivada).map((x) => [x.id, x.codigo, x.arquivadaPelaMae]), [['c', null, false], ['c1', null, true]])
const dupla = [
  { id: 'g', pai_id: null, ordem: 1, titulo: 'Elétrica', arquivada: true },
  { id: 'g1', pai_id: 'g', ordem: 1, titulo: 'Fiação', arquivada: true },
  { id: 'g2', pai_id: 'g', ordem: 2, titulo: 'Tomadas', arquivada: false },
]
conferir('filha arquivada dentro de mãe arquivada: desarquivar só ela não basta (bug da revisão)',
  montarArvore(dupla, { mostrarArquivadas: true }).map((x) => [x.id, x.arquivadaPelaMae]), [['g', false], ['g1', true], ['g2', true]])
conferir('filhas ativas: não conta as já arquivadas', filhasAtivas([
  { id: 'm', pai_id: null, ordem: 1, titulo: 'M', arquivada: false },
  { id: 'm1', pai_id: 'm', ordem: 1, titulo: 'A', arquivada: false },
  { id: 'm2', pai_id: 'm', ordem: 2, titulo: 'B', arquivada: true },
  { id: 'm2a', pai_id: 'm2', ordem: 1, titulo: 'C', arquivada: false },
], 'm'), 1)
conferir('mostrando arquivadas: a numeração das outras não muda', comArq.find((x) => x.id === 'd').codigo, '3')
conferir('lista vazia', montarArvore([]), [])

conferir('descendentes de Demolição', [...descendentes(L, 'a')].sort(), ['a1', 'a1x', 'a2'])
conferir('não pode ficar dentro de si nem das filhas',
  paisPossiveis(L, 'a').map((x) => x.id), ['b', 'd', 'o'])
conferir('nova atividade: pode ficar em qualquer ativa', paisPossiveis(L).length, 7)
conferir('próxima ordem na raiz', proximaOrdem(L, null), 6)
conferir('próxima ordem dentro de Demolição', proximaOrdem(L, 'a'), 3)
conferir('primeira filha', proximaOrdem(L, 'd'), 1)

// Formulário
conferir('tudo certo: sem erro', errosDaAtividade({ titulo: 'Reboco', inicio: '2026-12-07', fim: '2026-12-11' }), {})
conferir('título só com espaço', errosDaAtividade({ titulo: '   ', inicio: '2026-12-07', fim: '2026-12-07' }).titulo, 'Escreva o nome da atividade.')
conferir('título longo demais', Boolean(errosDaAtividade({ titulo: 'x'.repeat(121), inicio: '2026-12-07', fim: '2026-12-07' }).titulo), true)
conferir('sem datas', Object.keys(errosDaAtividade({ titulo: 'A' })), ['inicio', 'fim'])
conferir('término antes do início', errosDaAtividade({ titulo: 'A', inicio: '2026-12-10', fim: '2026-12-07' }).fim, 'O término não pode ser antes do início.')
conferir('motivo: o primeiro erro', motivoParaNaoSalvarAtividade({ titulo: '', inicio: '', fim: '' }), 'Escreva o nome da atividade.')
conferir('motivo: nenhum', motivoParaNaoSalvarAtividade({ titulo: 'A', inicio: '2026-12-07', fim: '2026-12-07' }), null)

// Calendário da obra
conferir('texto dos dias: seguidos', [textoDosDias([1, 2, 3, 4, 5]), textoDosDias([6, 1, 2, 3, 4, 5])], ['segunda a sexta', 'segunda a sábado'])
conferir('texto dos dias: salteados', textoDosDias([1, 3, 5]), 'Seg, Qua, Sex')
conferir('sábado de trabalho entra na conta', diasUteis('2026-12-07', '2026-12-13', { dias: [1, 2, 3, 4, 5, 6] }), 6)
conferir('feriado da obra sai da conta', diasUteis('2026-12-07', '2026-12-11', { feriados: ['2026-12-08'] }), 4)
conferir('calendário sem dia: recusa', errosDoCalendario({ dias: [], feriados: [] }).dias, 'Marque pelo menos um dia de trabalho.')
conferir('calendário com feriado inválido: recusa', Boolean(errosDoCalendario({ dias: [1], feriados: ['2026-02-30'] }).feriados), true)
conferir('calendário certo', errosDoCalendario({ dias: [1, 2], feriados: ['2026-12-08'] }), {})
conferir('feriados sem repetir e em ordem', arrumarFeriados(['2026-12-24', '2026-12-08', '2026-12-24']), ['2026-12-08', '2026-12-24'])

// Previsto x real (semana de 07 a 11/12/2026, segunda a sexta)
conferir('antes de começar: 0', previstoHoje('2026-12-07', '2026-12-11', '2026-12-04'), 0)
conferir('no fim e depois: 100', [previstoHoje('2026-12-07', '2026-12-11', '2026-12-11'), previstoHoje('2026-12-07', '2026-12-11', '2026-12-20')], [100, 100])
conferir('no primeiro dia: 1 de 5 = 20', previstoHoje('2026-12-07', '2026-12-11', '2026-12-07'), 20)
conferir('na quarta: 3 de 5 = 60', previstoHoje('2026-12-07', '2026-12-11', '2026-12-09'), 60)
conferir('fim de semana no meio não conta', previstoHoje('2026-12-10', '2026-12-15', '2026-12-13'), 50)

const E = [
  { id: 'g', pai_id: null, ordem: 1, titulo: 'Elétrica', inicio: '2026-12-07', fim: '2026-12-18', percentual: 99, arquivada: false },
  { id: 'g1', pai_id: 'g', ordem: 1, titulo: 'Fiação', inicio: '2026-12-07', fim: '2026-12-11', percentual: 100, arquivada: false },
  { id: 'g2', pai_id: 'g', ordem: 2, titulo: 'Tomadas', inicio: '2026-12-14', fim: '2026-12-18', percentual: 0, arquivada: false },
  { id: 'g3', pai_id: 'g', ordem: 3, titulo: 'Velha', inicio: '2026-12-07', fim: '2026-12-08', percentual: 0, arquivada: true },
  { id: 'h', pai_id: null, ordem: 2, titulo: 'Pintura', inicio: '2026-12-07', fim: '2026-12-11', percentual: 20, arquivada: false },
]
const av = comAvanco(montarArvore(E), '2026-12-09')
const de = (id) => av.find((x) => x.id === id)
conferir('grupo: real é a média das de dentro, não o digitado', [de('g').ehGrupo, de('g').real], [true, 50])
conferir('grupo: previsto pesado pelos dias úteis', de('g').previsto, 30)
conferir('arquivada não entra na conta do grupo', av.some((x) => x.id === 'g3'), false)
conferir('atividade: real é o lançado', [de('h').ehGrupo, de('h').real, de('h').previsto], [false, 20, 60])
conferir('atrasada quando real < previsto', [de('g').atrasada, de('g1').atrasada, de('h').atrasada], [false, false, true])
conferir('avanço da obra pesado pelos dias úteis', avancoGeral(av), { real: 40, previsto: 40, atrasada: false, atrasadas: 1 })
// Grupo com folga entre as de dentro: conta pelas atividades, não pelo tamanho do grupo
const F = [
  { id: 'k', pai_id: null, ordem: 1, titulo: 'Grupo', inicio: '2026-12-07', fim: '2026-12-18', percentual: 0, arquivada: false },
  { id: 'k1', pai_id: 'k', ordem: 1, titulo: 'A', inicio: '2026-12-07', fim: '2026-12-08', percentual: 100, arquivada: false },
  { id: 'k2', pai_id: 'k', ordem: 2, titulo: 'B', inicio: '2026-12-17', fim: '2026-12-18', percentual: 0, arquivada: false },
  { id: 'm', pai_id: null, ordem: 2, titulo: 'Pintura', inicio: '2026-12-07', fim: '2026-12-11', percentual: 20, arquivada: false },
]
conferir('avanço da obra: grupo com folga não pesa a folga', avancoGeral(comAvanco(montarArvore(F), '2026-12-09')).real, 33)
conferir('sem atividade: sem avanço', avancoGeral([]), null)

conferir('percentual: aceita 0 a 100', [lerPercentual('0'), lerPercentual(' 45 '), lerPercentual('100')], [0, 45, 100])
conferir('percentual: recusa o resto', [lerPercentual(''), lerPercentual('101'), lerPercentual('4,5'), lerPercentual('-1'), lerPercentual('abc')], [null, null, null, null, null])

// Escala das barras
const sem = escalaDoCronograma([{ inicio: '2026-12-09', fim: '2026-12-16' }], 'Semanas', '2026-12-07')
conferir('semanas: de segunda a domingo', sem.colunas.map((c) => c.rotulo), ['07/12', '14/12'])
conferir('semanas: colunas somam 100%', Math.round(sem.colunas.reduce((s, c) => s + c.largura, 0)), 100)
conferir('barra: começa na quarta (2 de 14 dias) e dura 8 dias', [Math.round(sem.barra('2026-12-09', '2026-12-16').esquerda * 100) / 100, Math.round(sem.barra('2026-12-09', '2026-12-16').largura * 100) / 100], [14.29, 57.14])
conferir('hoje dentro da escala', sem.hoje > 0 && sem.hoje < 10, true)
const mes = escalaDoCronograma([{ inicio: '2026-11-23', fim: '2027-01-10' }], 'Meses', '2027-03-01')
conferir('meses: rótulos', mes.colunas.map((c) => c.rotulo), ['nov/26', 'dez/26', 'jan/27'])
conferir('hoje fora da escala: sem linha', mes.hoje, null)
conferir('sem atividade: sem escala', escalaDoCronograma([], 'Meses', '2026-12-07'), null)

// Lookahead: restrições por semana (hoje = quarta, 09/12/2026)
const HOJE = '2026-12-09'
conferir('semanas: a partir da segunda desta semana', semanasDoLookahead(HOJE, 3), ['2026-12-07', '2026-12-14', '2026-12-21'])
conferir('restrição nova: na semana da atividade', semanaDaRestricao({ inicio: '2026-12-23' }, HOJE), '2026-12-21')
conferir('restrição nova: atividade já começada vai para esta semana', semanaDaRestricao({ inicio: '2026-11-02' }, HOJE), '2026-12-07')
conferir('voltar semana: não antes desta', [podeVoltarSemana({ semana_inicio: '2026-12-07' }, HOJE), podeVoltarSemana({ semana_inicio: '2026-12-14' }, HOJE)], [false, true])
const EAP_R = [
  { id: 'x', pai_id: null, ordem: 1, titulo: 'Hidráulica', inicio: '2026-12-01', fim: '2026-12-30', arquivada: false },
  { id: 'x1', pai_id: 'x', ordem: 1, titulo: 'Teste', inicio: '2026-12-14', fim: '2026-12-14', arquivada: false },
  { id: 'y', pai_id: null, ordem: 2, titulo: 'Velha', inicio: '2026-12-01', fim: '2026-12-30', arquivada: true },
]
const R = [
  { id: 'a', atividade_id: 'x1', descricao: 'Bomba', tipo: 'Equipamento', prazo: '2026-12-11', responsavel: 'Ana', semana_inicio: '2026-12-14', resolvida: false },
  { id: 'b', atividade_id: 'x1', descricao: 'Velha aberta', tipo: 'Material', prazo: '2026-12-01', responsavel: 'Bia', semana_inicio: '2026-11-23', resolvida: false },
  { id: 'c', atividade_id: 'x1', descricao: 'Velha resolvida', tipo: 'Material', prazo: '2026-12-01', responsavel: 'Bia', semana_inicio: '2026-11-23', resolvida: true },
  { id: 'd', atividade_id: 'x1', descricao: 'Resolvida na janela', tipo: 'Projeto', prazo: '2026-12-10', responsavel: 'Ana', semana_inicio: '2026-12-07', resolvida: true },
  { id: 'e', atividade_id: 'x1', descricao: 'Longe', tipo: 'Projeto', prazo: '2027-02-01', responsavel: 'Ana', semana_inicio: '2027-02-01', resolvida: false },
  { id: 'f', atividade_id: 'y', descricao: 'De arquivada', tipo: 'Projeto', prazo: '2026-12-10', responsavel: 'Ana', semana_inicio: '2026-12-07', resolvida: false },
  { id: 'g', atividade_id: 'x1', descricao: 'Antes na mesma semana', tipo: 'Método', prazo: '2026-12-08', responsavel: 'Ana', semana_inicio: '2026-12-07', resolvida: false },
]
const ids = (q) => q.colunas.map((c) => c.restricoes.map((r) => r.id))
const q = quadroDeRestricoes(R, EAP_R, { hoje: HOJE, semanas: 3 })
conferir('quadro: aberta antiga vem para esta semana; resolvida e de arquivada somem', ids(q), [['b', 'g'], ['a'], []])
conferir('quadro: antiga marcada como carregada e vencida', [q.colunas[0].restricoes[0].carregada, q.colunas[0].restricoes[0].vencida], [true, true])
conferir('quadro: depois da janela só conta', q.depois, 1)
conferir('quadro: contagens', [q.abertas, q.vencidas], [3, 2])
conferir('quadro: restrição leva a atividade com código', q.colunas[1].restricoes[0].atividade.codigo, '1.1')
conferir('quadro: mostrar resolvidas traz só as da janela, depois das abertas',
  ids(quadroDeRestricoes(R, EAP_R, { hoje: HOJE, semanas: 3, mostrarResolvidas: true })), [['b', 'g', 'd'], ['a'], []])
conferir('quadro: filtro de responsável', ids(quadroDeRestricoes(R, EAP_R, { hoje: HOJE, semanas: 3, responsavel: 'Bia' })), [['b'], [], []])
conferir('quadro: 6 semanas alcança mais longe', quadroDeRestricoes(R, EAP_R, { hoje: HOJE, semanas: 6 }).colunas.length, 6)
conferir('mover a que veio de semana passada: → vai para a próxima, não para a seguinte da antiga',
  semanaAoMover({ semana_inicio: '2026-11-23' }, 1, HOJE), '2026-12-14')
conferir('mover: ← nesta semana recusa; ← na próxima volta para esta',
  [semanaAoMover({ semana_inicio: '2026-12-07' }, -1, HOJE), semanaAoMover({ semana_inicio: '2026-12-14' }, -1, HOJE)], [null, '2026-12-07'])
conferir('semana de partida: antiga vira esta; futura fica', [semanaAtualDaRestricao({ semana_inicio: '2026-11-23' }, HOJE), semanaAtualDaRestricao({ semana_inicio: '2026-12-21' }, HOJE)], ['2026-12-07', '2026-12-21'])
conferir('quadro: semana_inicio fora da segunda cai na coluna certa (não em "depois")',
  ids(quadroDeRestricoes([{ ...R[0], id: 'q', semana_inicio: '2026-12-23' }], EAP_R, { hoje: HOJE, semanas: 3 })), [[], [], ['q']])
conferir('responsáveis sem repetir, em ordem', responsaveisDasRestricoes(R), ['Ana', 'Bia'])
conferir('restrição vazia: todos os avisos', Object.keys(errosDaRestricao({})), ['atividade_id', 'descricao', 'tipo', 'prazo', 'responsavel'])
conferir('restrição: tipo fora da lista', errosDaRestricao({ atividade_id: 'x', descricao: 'a', tipo: 'Clima', prazo: HOJE, responsavel: 'Ana' }), { tipo: 'Escolha o tipo.' })
conferir('restrição completa: sem aviso', errosDaRestricao({ atividade_id: 'x', descricao: ' a ', tipo: 'Mão de Obra', prazo: HOJE, responsavel: 'Ana' }), {})

// Onde a atividade da EAP pode ficar (veio de tests/dados-planejamento.mjs quando a EAP foi para o banco)
const ARV = [
  { id: 'g1', pai_id: null, ordem: 1, titulo: 'Hidráulica', arquivada: false },
  { id: 'g1a', pai_id: 'g1', ordem: 1, titulo: 'Tubos', arquivada: false },
  { id: 'g2', pai_id: null, ordem: 2, titulo: 'Elétrica', arquivada: true },
  { id: 'g2a', pai_id: 'g2', ordem: 1, titulo: 'Fiação', arquivada: false },
]
conferir('pendurar: na raiz pode', motivoParaNaoPendurar(ARV, null, null), null)
conferir('pendurar: dentro de ativa pode', motivoParaNaoPendurar(ARV, null, 'g1'), null)
conferir('pendurar: não fica dentro de arquivada', motivoParaNaoPendurar(ARV, null, 'g2'), 'A atividade escolhida para ficar dentro não está nesta obra.')
conferir('pendurar: nem dentro de filha de arquivada (bug da revisão)', motivoParaNaoPendurar(ARV, null, 'g2a'), 'A atividade escolhida para ficar dentro não está nesta obra.')
conferir('pendurar: nem dentro de atividade que não existe nesta obra', motivoParaNaoPendurar(ARV, null, 'outra-obra'), 'A atividade escolhida para ficar dentro não está nesta obra.')
conferir('pendurar: grupo não fica dentro da própria filha', motivoParaNaoPendurar(ARV, ARV[0], 'g1a'), 'Uma atividade não pode ficar dentro dela mesma.')
conferir('pendurar: nem dentro de si', motivoParaNaoPendurar(ARV, ARV[0], 'g1'), 'Uma atividade não pode ficar dentro dela mesma.')
conferir('pendurar: filha da arquivada continua onde está ao editar', motivoParaNaoPendurar(ARV, ARV[3], 'g2'), null)

// Mensagens do banco
conferir('RLS vira frase de permissão', mensagemDoPlanejamento({ code: '42501', message: 'new row violates row-level security policy' }), 'Você não tem permissão para fazer isso nesta obra.')
conferir('trava do banco passa o texto', mensagemDoPlanejamento({ code: '23514', message: 'O serviço escolhido não está nesta obra.' }), 'O serviço escolhido não está nesta obra.')
conferir('CHECK em inglês não aparece', mensagemDoPlanejamento({ code: '23514', message: 'new row violates check constraint "x"' }), 'Algum campo está com valor inválido. Confira e tente de novo.')
conferir('sem internet', mensagemDoPlanejamento({ message: 'TypeError: Failed to fetch' }).startsWith('Sem conexão'), true)

console.log(`${ok}/${tot} — planejamento`)
if (ok !== tot) process.exit(1)
