// Regras do Gemba Walk (Qualidade): observações de desperdício na obra.
// Regra pura: sem React, sem banco, sem window.
import { SITUACOES_GEMBA, TIPOS_DESPERDICIO } from './situacoes.js'
import { segundaDaSemana, somarDias } from './formato.js'

const RESOLVIDO = SITUACOES_GEMBA[2]
const normal = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const ehData = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t ?? '')

// Vencida: tem prazo, ele já passou e a observação não foi resolvida. Sem prazo nunca vence.
export const observacaoVencida = (o, hoje) => o.situacao !== RESOLVIDO && ehData(o.prazo) && o.prazo < hoje

// Quantas vezes cada tipo aparece, do maior para o menor. Só os que aparecem.
// Empate: na ordem da lista oficial. Uma observação com dois tipos conta nos dois.
export function rankingDeDesperdicios(lista) {
  const conta = new Map(TIPOS_DESPERDICIO.map((t) => [t, 0]))
  for (const o of lista) for (const t of new Set(o.desperdicios ?? [])) if (conta.has(t)) conta.set(t, conta.get(t) + 1)
  return [...conta].filter(([, n]) => n > 0).map(([tipo, quantidade]) => ({ tipo, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || TIPOS_DESPERDICIO.indexOf(a.tipo) - TIPOS_DESPERDICIO.indexOf(b.tipo))
}

export const PRAZOS_GEMBA = ['Todos', 'Vencidos', 'Hoje', 'Esta semana', 'Sem prazo']

// Filtro da tela. "Esta semana" = de segunda a domingo de hoje.
export function filtrarObservacoes(lista, { tipo = '', prazo = 'Todos', busca = '' } = {}, hoje) {
  const termo = normal(busca).trim()
  const segunda = segundaDaSemana(hoje)
  const domingo = somarDias(segunda, 6)
  return lista.filter((o) => {
    if (tipo && !(o.desperdicios ?? []).includes(tipo)) return false
    if (prazo === 'Vencidos' && !observacaoVencida(o, hoje)) return false
    if (prazo === 'Hoje' && o.prazo !== hoje) return false
    if (prazo === 'Esta semana' && !(ehData(o.prazo) && o.prazo >= segunda && o.prazo <= domingo)) return false
    if (prazo === 'Sem prazo' && ehData(o.prazo)) return false
    if (termo) {
      const texto = normal([o.local, o.descricao, o.causa_raiz, o.acao, o.responsavel, ...(o.desperdicios ?? [])].join(' '))
      if (!texto.includes(termo)) return false
    }
    return true
  })
}

// As três colunas do quadro. Em cada uma: vencidas primeiro, depois pelo prazo
// (sem prazo por último), depois a mais recente.
export function colunasDoGemba(lista, hoje) {
  const peso = (o) => (observacaoVencida(o, hoje) ? 0 : ehData(o.prazo) ? 1 : 2)
  const ordem = (a, b) => peso(a) - peso(b) || (a.prazo ?? '').localeCompare(b.prazo ?? '') || (b.data ?? '').localeCompare(a.data ?? '')
  return SITUACOES_GEMBA.map((situacao) => ({ situacao, itens: lista.filter((o) => o.situacao === situacao).sort(ordem) }))
}

export function responsaveisDoGemba(lista) {
  return [...new Set(lista.map((o) => o.responsavel?.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export function errosDaObservacao({ local, descricao, desperdicios, responsavel, data, prazo } = {}) {
  const erros = {}
  if (!local?.trim()) erros.local = 'Diga onde foi visto (ex.: Pátio, frente da escola).'
  if (!descricao?.trim()) erros.descricao = 'Descreva o que foi visto.'
  const tipos = desperdicios ?? []
  if (tipos.length === 0) erros.desperdicios = 'Escolha pelo menos um tipo de desperdício.'
  else if (tipos.some((t) => !TIPOS_DESPERDICIO.includes(t))) erros.desperdicios = 'Tipo de desperdício fora da lista.'
  if (!responsavel?.trim()) erros.responsavel = 'Diga quem cuida da ação.'
  if (!ehData(data)) erros.data = 'Diga a data da observação.'
  if (prazo && !ehData(prazo)) erros.prazo = 'Data de prazo inválida.'
  else if (prazo && ehData(data) && prazo < data) erros.prazo = 'O prazo não pode ser antes da observação.'
  return erros
}

export const motivoParaNaoSalvarObservacao = (dados) => Object.values(errosDaObservacao(dados))[0] ?? null

// No quadro dá para ir e voltar entre as colunas (uma ação pode emperrar);
// só não faz sentido "mover" para onde já está.
export function motivoParaNaoMoverObservacao(o, para) {
  if (!o) return 'Observação não encontrada nesta obra.'
  if (!SITUACOES_GEMBA.includes(para)) return 'Situação fora da lista.'
  if (o.situacao === para) return `Ela já está em "${para}".`
  return null
}
