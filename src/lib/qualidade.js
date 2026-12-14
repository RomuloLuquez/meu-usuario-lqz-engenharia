// Regras do módulo Qualidade. Regra pura: sem React, sem banco, sem window.
// Etapa 1: Pendências (vistoria rápida). FVS e Gemba Walk entram nas próximas.
import { SITUACOES_PENDENCIA } from './situacoes.js'
import { segundaDaSemana, somarDias } from './formato.js'

const [PENDENTE, EM_ANDAMENTO, RESOLVIDO] = SITUACOES_PENDENCIA

// Tira acento e caixa para a busca achar "agua" em "Água".
const normal = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const ehData = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t ?? '')

// ── Pendências ──────────────────────────────────────────────

// Vencida: o prazo já passou e ela ainda não foi resolvida.
export const pendenciaVencida = (p, hoje) => p.situacao !== RESOLVIDO && ehData(p.prazo) && p.prazo < hoje

export function contarPendencias(lista) {
  return {
    total: lista.length,
    pendentes: lista.filter((p) => p.situacao === PENDENTE).length,
    emAndamento: lista.filter((p) => p.situacao === EM_ANDAMENTO).length,
    resolvidos: lista.filter((p) => p.situacao === RESOLVIDO).length,
  }
}

// Quem tem mais coisa em aberto (Pendente ou Em andamento) vem primeiro.
export function pendentesPorResponsavel(lista) {
  const conta = new Map()
  for (const p of lista) {
    if (p.situacao === RESOLVIDO) continue
    const nome = p.responsavel?.trim() || 'Sem responsável'
    conta.set(nome, (conta.get(nome) ?? 0) + 1)
  }
  return [...conta].map(([responsavel, quantidade]) => ({ responsavel, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade || a.responsavel.localeCompare(b.responsavel, 'pt-BR'))
}

// Os nomes que já apareceram, para a lista de sugestões e o filtro.
export function responsaveisDasPendencias(lista) {
  return [...new Set(lista.map((p) => p.responsavel?.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export const PRAZOS_FILTRO = ['Todos', 'Atrasados', 'Hoje', 'Esta semana']

// Filtro da tela. `prazo`: um de PRAZOS_FILTRO. "Esta semana" = de segunda a domingo de hoje.
export function filtrarPendencias(lista, { situacao = '', responsavel = '', prazo = 'Todos', busca = '' } = {}, hoje) {
  const termo = normal(busca).trim()
  const segunda = segundaDaSemana(hoje)
  const domingo = somarDias(segunda, 6)
  return lista.filter((p) => {
    if (situacao && p.situacao !== situacao) return false
    if (responsavel && (p.responsavel?.trim() || '') !== responsavel) return false
    if (prazo === 'Atrasados' && !pendenciaVencida(p, hoje)) return false
    if (prazo === 'Hoje' && p.prazo !== hoje) return false
    if (prazo === 'Esta semana' && !(p.prazo >= segunda && p.prazo <= domingo)) return false
    if (termo) {
      const texto = normal([`#${p.numero}`, p.descricao, p.local, p.pavimento, p.empresa_nome, p.responsavel].join(' '))
      if (!texto.includes(termo)) return false
    }
    return true
  })
}

// Ordem da grade: vencidas primeiro, depois pelo prazo; resolvidas no fim.
export function ordenarPendencias(lista, hoje) {
  const peso = (p) => (p.situacao === RESOLVIDO ? 2 : pendenciaVencida(p, hoje) ? 0 : 1)
  return [...lista].sort((a, b) => peso(a) - peso(b) || (a.prazo ?? '').localeCompare(b.prazo ?? '') || a.numero - b.numero)
}

export function errosDaPendencia({ descricao, local, responsavel, prazo, data_vistoria } = {}) {
  const erros = {}
  if (!descricao?.trim()) erros.descricao = 'Descreva o problema.'
  if (!local?.trim()) erros.local = 'Diga onde fica (ex.: Banheiro social).'
  if (!responsavel?.trim()) erros.responsavel = 'Diga quem acompanha a correção.'
  if (!ehData(prazo)) erros.prazo = 'Diga o prazo para corrigir.'
  if (!ehData(data_vistoria)) erros.data_vistoria = 'Diga a data da vistoria.'
  else if (ehData(prazo) && prazo < data_vistoria) erros.prazo = 'O prazo não pode ser antes da vistoria.'
  return erros
}

export const motivoParaNaoSalvarPendencia = (dados) => Object.values(errosDaPendencia(dados))[0] ?? null

// O fluxo anda por botões, um passo de cada vez: Pendente → Em andamento → Resolvido.
export function proximaSituacaoDaPendencia(situacao) {
  if (situacao === PENDENTE) return EM_ANDAMENTO
  if (situacao === EM_ANDAMENTO) return RESOLVIDO
  return null
}

export const rotuloDoPasso = (para) => (para === EM_ANDAMENTO ? 'Colocar em andamento' : para === RESOLVIDO ? 'Resolver' : null)

// Por que não dá para levar a pendência para `para` (ou null se dá).
// Resolver exige a foto de evidência da correção.
export function motivoParaNaoMoverPendencia(p, para, { foto_evidencia_url } = {}) {
  if (!p) return 'Pendência não encontrada nesta obra.'
  if (proximaSituacaoDaPendencia(p.situacao) !== para) {
    return p.situacao === RESOLVIDO ? 'Esta pendência já foi resolvida.' : `Daqui o próximo passo é "${proximaSituacaoDaPendencia(p.situacao)}".`
  }
  if (para === RESOLVIDO && !foto_evidencia_url) return 'Tire a foto da correção para resolver.'
  return null
}

// ── Observações: texto acumulativo, a mais nova em cima ─────
const dois = (n) => String(n).padStart(2, '0')

// [DD/MM/AAAA HH:MM] na hora local (nunca UTC).
export const carimbo = (d) => `[${dois(d.getDate())}/${dois(d.getMonth() + 1)}/${d.getFullYear()} ${dois(d.getHours())}:${dois(d.getMinutes())}]`

// Anexa a nota nova em cima do histórico. Nota vazia não muda nada.
export function anexarObservacao(historico, texto, quando) {
  const nota = texto?.trim()
  if (!nota) return historico ?? ''
  const linha = `${carimbo(quando)} ${nota}`
  return historico?.trim() ? `${linha}\n${historico}` : linha
}

// Separa o histórico em notas, para a tela mostrar uma por linha.
export function notasDasObservacoes(historico) {
  return String(historico ?? '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^\[([^\]]+)\]\s*(.*)$/)
    return m ? { quando: m[1], texto: m[2] } : { quando: null, texto: l }
  })
}

// ── Fotos da Qualidade (bucket privado "qualidade") ─────────
// Caminho no bucket: <obra_id>/<id>.jpg (a pasta é a obra; o banco confere).
export const caminhoDaFotoDaQualidade = (obraId, id) => `${obraId}/${id}.jpg`

// Foto guardada no bucket (e não foto de exemplo `data:` nem prévia local `blob:`).
export const ehCaminhoDeFoto = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[^/]+$/.test(v)
