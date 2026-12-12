// ============================================================
// RELATÓRIOS (BI) — regra pura. Sem React, sem banco, sem window.
// Recebe as listas de UMA obra (dadosDoBi, em dados.js) e devolve números
// prontos para os gráficos. Cada painel nasce do que existe:
//   - lista vazia ou ausente → a função devolve null e a tela mostra
//     "Painel bloqueado", dizendo qual módulo libera aquele gráfico;
//   - nunca devolve NaN: sem base para a conta, o número é null ("—").
// ============================================================
import { segundaDaSemana, somarDias, diasEntre, centavos } from './formato.js'
import { montarArvore, comAvanco, previstoHoje, diasUteis } from './planejamento.js'
import { SITUACOES_ATIVIDADE, SITUACOES_CONTRATO_EMPREITEIRO } from './situacoes.js'

const [, , CONCLUIDA] = SITUACOES_ATIVIDADE
const [ELABORACAO, ENVIADO] = SITUACOES_CONTRATO_EMPREITEIRO

// Qual módulo libera cada parte, com o nome que aparece no menu.
export const MODULO_DO_PAINEL = {
  evolucao: 'Planejamento (EAP)',
  curvaS: 'Planejamento (EAP)',
  ppc: 'Planejamento (lista da semana)',
  custo: 'Empreiteiros',
}

const temItens = (lista) => Array.isArray(lista) && lista.length > 0

// Parte ÷ total em %, inteiro. Sem total não há porcentagem: null.
export function porcentagem(parte, total) {
  if (!(total > 0)) return null
  return Math.round((parte / total) * 100)
}

// As atividades da EAP que contam no avanço: sem filhas e não arquivadas,
// com o peso de cada uma (dias úteis), a mesma conta de avancoGeral.
function folhasComPeso(eap, hoje, calendario) {
  const linhas = comAvanco(montarArvore(eap), hoje, calendario)
  return linhas
    .filter((x) => !x.arquivada && !x.ehGrupo)
    .map((f) => ({ ...f, peso: Math.max(diasUteis(f.inicio, f.fim, calendario), 1) }))
}

const mediaPesada = (folhas, valor) => {
  const soma = folhas.reduce((s, f) => s + f.peso, 0)
  return folhas.reduce((s, f) => s + valor(f) * f.peso, 0) / soma
}

// ── KPI: evolução (% real x % planejado para hoje) ────────────
export function evolucao(eap, hoje, calendario = {}) {
  if (!temItens(eap)) return null
  const folhas = folhasComPeso(eap, hoje, calendario)
  if (folhas.length === 0) return null
  const real = Math.round(mediaPesada(folhas, (f) => f.real))
  const previsto = Math.round(mediaPesada(folhas, (f) => f.previsto))
  return { real, previsto, diferenca: real - previsto, atrasada: real < previsto }
}

// ── KPI: prazo (dias até o término previsto da obra) ──────────
// Positivo: faltam N dias. Negativo: passou do prazo há N dias.
export function prazo(obra, hoje) {
  if (!obra?.data_prevista_termino) return null
  const dias = diasEntre(hoje, obra.data_prevista_termino)
  return { dias, termino: obra.data_prevista_termino, vencido: dias < 0 }
}

// ── KPI: custo medido (boletins dos contratos de empreiteiros) ──
// `contratos` já vem com total e medido (dados.js, montarContratoEmpreiteiro).
// Soma em centavos para 0,1 + 0,2 dar 0,3. Contrato em elaboração ou ainda
// esperando aprovação não está contratado: não entra no total.
export function custoMedido(contratos) {
  if (!temItens(contratos)) return null
  const fechados = contratos.filter((c) => c.situacao !== ELABORACAO && c.situacao !== ENVIADO)
  const medido = fechados.reduce((s, c) => s + centavos(c.medido ?? 0), 0)
  const total = fechados.reduce((s, c) => s + centavos(c.total ?? 0), 0)
  return {
    medido: medido / 100, total: total / 100,
    percentual: porcentagem(medido, total),
    contratosMedidos: fechados.filter((c) => (c.medido ?? 0) > 0).length,
  }
}

// ── Curva S: % planejado x % real acumulado, semana a semana ──
// Planejado: cada atividade sobe em linha reta pelos dias úteis entre o
// início e o fim dela (previstoHoje), medido no fim de cada semana.
// Real: a EAP guarda só o % de hoje, não o histórico. Por isso o real de
// cada atividade é espalhado em linha reta do início dela até hoje (ou até
// o fim, se já está em 100%). É uma estimativa e a tela diz isso. O ponto da
// semana atual é medido hoje, e bate com a Evolução. O real para nele.
export function curvaS(eap, hoje, calendario = {}) {
  if (!temItens(eap)) return null
  const folhas = folhasComPeso(eap, hoje, calendario)
  if (folhas.length === 0) return null

  // Começa uma semana antes da primeira atividade: a curva sai do zero.
  const primeira = somarDias(segundaDaSemana(folhas.reduce((m, f) => (f.inicio < m ? f.inicio : m), folhas[0].inicio)), -7)
  const fimDoPlano = folhas.reduce((m, f) => (f.fim > m ? f.fim : m), folhas[0].fim)
  const semanaDeHoje = segundaDaSemana(hoje)
  let ultima = segundaDaSemana(fimDoPlano > hoje ? fimDoPlano : hoje)
  // O plano acaba nesta semana? Mais uma, para a linha planejada chegar ao fim
  // (o ponto da semana atual é medido hoje, não no domingo).
  if (ultima === semanaDeHoje && fimDoPlano >= hoje) ultima = somarDias(ultima, 7)

  const realAte = (f, data) => {
    if (f.percentual <= 0) return 0
    // Hoje vale o % lançado, mesmo de atividade adiantada (que ainda nem
    // começaria): o ponto de hoje bate sempre com a Evolução.
    if (data >= hoje) return f.percentual
    if (data < f.inicio) return 0
    const chegou = f.percentual >= 100 && f.fim < hoje ? f.fim : hoje
    const fim = chegou < f.inicio ? f.inicio : chegou
    return (f.percentual * previstoHoje(f.inicio, fim, data, calendario)) / 100
  }

  const semanas = []
  for (let s = primeira; s <= ultima; s = somarDias(s, 7)) {
    // Cada ponto vale no fim da semana; na semana atual, vale hoje (igual à Evolução).
    const data = s === semanaDeHoje ? hoje : somarDias(s, 6)
    const previsto = Math.round(mediaPesada(folhas, (f) => previstoHoje(f.inicio, f.fim, data, calendario)))
    const real = s > semanaDeHoje ? null : Math.round(mediaPesada(folhas, (f) => realAte(f, data)))
    semanas.push({ inicio: s, previsto, real })
  }
  return { semanas, indiceDeHoje: semanas.findIndex((x) => x.inicio === semanaDeHoje) }
}

// ── PPC geral (Percentual de Planos Concluídos) ───────────────
// Das atividades da lista da semana cujo dia previsto já chegou (até hoje):
// quantas foram concluídas. Tarefa de quinta não pesa contra na segunda.
// Sem dia previsto, conta quando a semana dela já fechou.
const jaVenceu = (a, hoje) => (a.dia_previsto ? a.dia_previsto <= hoje : a.semana_inicio < segundaDaSemana(hoje))

export function ppcGeral(atividades, hoje) {
  if (!temItens(atividades)) return null
  const ateHoje = atividades.filter((a) => jaVenceu(a, hoje))
  if (ateHoje.length === 0) return null
  const concluidas = ateHoje.filter((a) => a.situacao === CONCLUIDA).length
  return { concluidas, total: ateHoje.length, percentual: porcentagem(concluidas, ateHoje.length) }
}

// ── O painel executivo inteiro ────────────────────────────────
// Cada parte é null quando o módulo dela não tem dados (a tela bloqueia).
export function painelExecutivo({ obra, eap, calendario, atividades, contratos }, hoje) {
  return {
    evolucao: evolucao(eap, hoje, calendario),
    prazo: prazo(obra, hoje),
    custo: custoMedido(contratos),
    curvaS: curvaS(eap, hoje, calendario),
    ppc: ppcGeral(atividades, hoje),
  }
}
