// Regras dos Relatórios (src/lib/bi.js). Node puro.
import { porcentagem, evolucao, prazo, custoMedido, curvaS, ppcGeral, painelExecutivo } from '../src/lib/bi.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

const HOJE = '2026-12-09' // quarta-feira; semana de 07/12 a 13/12
const at = (id, inicio, fim, percentual, extra = {}) => ({
  id, obra_id: 'o1', pai_id: null, ordem: Number(id.replace(/\D/g, '')) || 1, titulo: id, inicio, fim, percentual, arquivada: false, ...extra,
})

// ── porcentagem ──
conferir('sem total: null, nunca NaN', porcentagem(0, 0), null)
conferir('arredonda', porcentagem(1, 3), 33)

// ── vazio bloqueia ──
const vazio = painelExecutivo({ obra: null, eap: [], calendario: {}, atividades: [], contratos: [] }, HOJE)
conferir('obra sem nada: tudo null', vazio, { evolucao: null, prazo: null, custo: null, curvaS: null, ppc: null })
conferir('listas ausentes também', painelExecutivo({}, HOJE), { evolucao: null, prazo: null, custo: null, curvaS: null, ppc: null })
conferir('EAP só com arquivadas: null', evolucao([at('a1', '2026-11-02', '2026-11-06', 100, { arquivada: true })], HOJE), null)

// ── evolução ──
// a1: 09/11 a 13/11 (5 úteis; 02/11 é Finados, por isso não usar), previsto 100, real 100.
// a2: 07/12 a 11/12 (5 úteis), previsto hoje 3/5 = 60, real 0.
const eap = [at('a1', '2026-11-09', '2026-11-13', 100), at('a2', '2026-12-07', '2026-12-11', 0)]
conferir('evolução pesada pelos dias úteis', evolucao(eap, HOJE), { real: 50, previsto: 80, diferenca: -30, atrasada: true })
conferir('grupo não conta duas vezes', evolucao([...eap, at('g9', '2026-11-02', '2026-12-11', 50), at('f9', '2026-12-07', '2026-12-11', 100, { pai_id: 'g9' })], HOJE).real, 67)

// ── prazo ──
conferir('faltam dias', prazo({ data_prevista_termino: '2026-12-19' }, HOJE), { dias: 10, termino: '2026-12-19', vencido: false })
conferir('passou do prazo', prazo({ data_prevista_termino: '2026-12-01' }, HOJE).vencido, true)
conferir('obra sem término: null', prazo({ data_prevista_termino: null }, HOJE), null)

// ── custo medido ──
const contratos = [{ total: 0.1, medido: 0.1 }, { total: 0.2, medido: 0.2 }, { total: 100, medido: 0 }]
conferir('soma em centavos (0,1 + 0,2 = 0,3)', custoMedido(contratos).medido, 0.3)
conferir('conta só os medidos', custoMedido(contratos).contratosMedidos, 2)
const comRascunho = [{ situacao: 'Aprovado / Ativo', total: 100, medido: 50 }, { situacao: 'Em Elaboração', total: 900, medido: 0 }, { situacao: 'Enviado p/ Aprovação', total: 500, medido: 0 }, { situacao: 'Concluído', total: 100, medido: 100 }]
conferir('contrato em elaboração ou esperando aprovação não entra no contratado', [custoMedido(comRascunho).total, custoMedido(comRascunho).percentual], [200, 75])
conferir('só rascunhos: sem valor, nunca NaN', custoMedido([{ situacao: 'Em Elaboração', total: 900, medido: 0 }]).percentual, null)
conferir('contrato sem valor não dá NaN', custoMedido([{ total: 0, medido: 0 }]).percentual, null)

// ── curva S ──
const curva = curvaS(eap, HOJE)
conferir('começa uma semana antes; plano acaba nesta semana: vai até a seguinte', [curva.semanas[0].inicio, curva.semanas.at(-1).inicio], ['2026-11-02', '2026-12-14'])
conferir('uma semana a cada 7 dias', curva.semanas.length, 7)
conferir('sai do zero (uma semana antes da primeira)', [curva.semanas[0].previsto, curva.semanas[0].real], [0, 0])
conferir('planejado acumulado nunca desce', curva.semanas.every((s, i) => i === 0 || s.previsto >= curva.semanas[i - 1].previsto), true)
conferir('planejado chega a 100 no fim', curva.semanas.at(-1).previsto, 100)
conferir('semana de hoje bate com a evolução (real e planejado)', [curva.semanas[curva.indiceDeHoje].real, curva.semanas[curva.indiceDeHoje].previsto], [50, 80])
conferir('real nunca desce', curva.semanas.filter((s) => s.real !== null).every((s, i, l) => i === 0 || s.real >= l[i - 1].real), true)
// Atividade adiantada: começa semana que vem, mas já tem 20% lançado.
const adiantada = [...eap, at('a3', '2026-12-14', '2026-12-18', 20)]
const curvaAdiantada = curvaS(adiantada, HOJE)
conferir('atividade adiantada: o real de hoje bate com a evolução', curvaAdiantada.semanas[curvaAdiantada.indiceDeHoje].real, evolucao(adiantada, HOJE).real)
const longa = curvaS([at('a1', '2026-11-02', '2027-01-29', 40)], HOJE)
conferir('real para na semana de hoje', longa.semanas.filter((s) => s.real !== null).at(-1).inicio, '2026-12-07')
conferir('plano que acaba depois: termina na semana do fim', longa.semanas.at(-1).inicio, '2027-01-25')
conferir('nenhum ponto NaN', longa.semanas.every((s) => Number.isFinite(s.previsto) && (s.real === null || Number.isFinite(s.real))), true)

// ── PPC geral ──
const ativ = (semana_inicio, dia_previsto, situacao) => ({ semana_inicio, dia_previsto, situacao })
const lista = [
  ativ('2026-11-30', '2026-12-01', 'Concluída'), ativ('2026-11-30', '2026-12-04', 'Não feita'),
  ativ('2026-12-07', '2026-12-08', 'Concluída'), ativ('2026-12-07', '2026-12-09', 'Planejada'), // vence hoje: conta
  ativ('2026-12-07', '2026-12-11', 'Planejada'), // sexta desta semana: ainda não conta
  ativ('2026-12-14', '2026-12-15', 'Planejada'),
]
conferir('conta só o que já venceu (até hoje)', ppcGeral(lista, HOJE), { concluidas: 2, total: 4, percentual: 50 })
conferir('tarefa de sexta não pesa contra na quarta', ppcGeral([ativ('2026-12-07', '2026-12-11', 'Planejada'), ativ('2026-12-07', '2026-12-07', 'Concluída')], HOJE).percentual, 100)
conferir('sem dia previsto: conta só com a semana fechada', ppcGeral([ativ('2026-11-30', null, 'Não feita'), ativ('2026-12-07', null, 'Planejada')], HOJE).total, 1)
conferir('nada vencido ainda: null', ppcGeral([ativ('2026-12-07', '2026-12-11', 'Planejada'), ativ('2026-12-14', '2026-12-15', 'Planejada')], HOJE), null)

console.log(`${ok}/${tot} — bi`)
process.exit(ok === tot ? 0 : 1)
