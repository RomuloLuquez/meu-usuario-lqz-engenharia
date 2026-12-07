// Regras do Planejamento (src/lib/planejamento.js). Node puro.
import {
  feriadosNacionais, ehDiaUtil, diasUteis, textoDiasUteis, dataValida, montarArvore, descendentes, paisPossiveis, filhasAtivas,
  proximaOrdem, errosDaAtividade, motivoParaNaoSalvarAtividade,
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
conferir('feriado informado substitui os nacionais', ehDiaUtil('2026-12-25', { feriados: [] }), true)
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

console.log(`${ok}/${tot} — planejamento`)
if (ok !== tot) process.exit(1)
