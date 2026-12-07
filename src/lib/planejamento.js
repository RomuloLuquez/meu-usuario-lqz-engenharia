// Regras do Planejamento (Last Planner): EAP, dias úteis e, nas próximas
// abas, cronograma, restrições e PPC. Regra pura: sem React, sem banco.
// As quatro abas leem a MESMA lista de atividades (a EAP da obra).
import { paraData, somarDias } from './formato.js'

// ── Dias úteis ────────────────────────────────────────────────
// Calendário padrão: segunda a sexta, sem os feriados nacionais.
// Carnaval (segunda e terça) entra como feriado: obra não trabalha.
export const DIAS_DE_TRABALHO_PADRAO = [1, 2, 3, 4, 5] // 0 = domingo

// Domingo de Páscoa (algoritmo de Meeus), base do Carnaval e da Sexta-feira Santa.
function pascoa(ano) {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

export function feriadosNacionais(ano) {
  const p = pascoa(ano)
  const fixos = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']
  return [...fixos.map((md) => `${ano}-${md}`), somarDias(p, -48), somarDias(p, -47), somarDias(p, -2)].sort()
}

// calendario: { dias: [1..5], feriados: ['AAAA-MM-DD', ...] }. Sem feriados
// informados, usa os nacionais do ano de cada data.
export function ehDiaUtil(iso, calendario = {}) {
  const dias = calendario.dias ?? DIAS_DE_TRABALHO_PADRAO
  if (!dias.includes(paraData(iso).getDay())) return false
  const feriados = calendario.feriados ?? feriadosNacionais(Number(iso.slice(0, 4)))
  return !feriados.includes(iso)
}

// Dias úteis de `inicio` a `fim`, contando os dois. Fim antes do início: 0.
export function diasUteis(inicio, fim, calendario = {}) {
  if (!dataValida(inicio) || !dataValida(fim) || fim < inicio) return 0
  let n = 0
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) if (ehDiaUtil(d, calendario)) n++
  return n
}

export const textoDiasUteis = (n) => `${n} ${n === 1 ? 'dia útil' : 'dias úteis'}`

export function dataValida(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const [a, m, d] = iso.split('-').map(Number)
  const dt = paraData(iso)
  return dt.getFullYear() === a && dt.getMonth() === m - 1 && dt.getDate() === d
}

// ── A árvore da EAP ───────────────────────────────────────────
const porOrdem = (a, b) => (a.ordem - b.ordem) || a.titulo.localeCompare(b.titulo, 'pt-BR')

// Pai que não está na lista (apagado, de outra obra) vira raiz: nada some da tela.
const paiDe = (lista, item) => (item.pai_id && lista.some((x) => x.id === item.pai_id) ? item.pai_id : null)

// A lista em ordem de leitura (pai, depois os filhos), com código automático
// (1, 1.1, 1.1.1), nível e se tem filhos. Arquivada não ganha código nem
// empurra a numeração; os filhos de uma arquivada saem junto com ela.
// Com `mostrarArquivadas`, elas aparecem no lugar delas, sem código.
export function montarArvore(lista, { mostrarArquivadas = false } = {}) {
  const saida = []
  const visitar = (paiId, prefixo, nivel, dentroDeArquivada) => {
    let n = 0
    for (const item of lista.filter((x) => paiDe(lista, x) === paiId).sort(porOrdem)) {
      const arquivada = dentroDeArquivada || item.arquivada
      if (arquivada && !mostrarArquivadas) continue
      const codigo = arquivada ? null : `${prefixo}${++n}`
      const temFilhos = lista.some((x) => x.pai_id === item.id)
      // arquivadaPelaMae: alguma de cima está arquivada; desarquivar esta sozinha não a traz de volta.
      saida.push({ ...item, codigo, nivel, temFilhos, arquivada, arquivadaPelaMae: dentroDeArquivada })
      visitar(item.id, codigo ? `${codigo}.` : prefixo, nivel + 1, arquivada)
    }
  }
  visitar(null, '', 0, false)
  return saida
}

export function descendentes(lista, id) {
  const achados = new Set()
  const pilha = [id]
  while (pilha.length) {
    const atual = pilha.pop()
    for (const x of lista) {
      if (x.pai_id === atual && !achados.has(x.id)) { achados.add(x.id); pilha.push(x.id) }
    }
  }
  return achados
}

// Quantas filhas (em qualquer nível) ainda estão ativas: as que saem junto ao arquivar.
export function filhasAtivas(lista, id) {
  const ativas = new Set(montarArvore(lista).map((x) => x.id))
  return [...descendentes(lista, id)].filter((x) => ativas.has(x)).length
}

// Onde a atividade `id` pode ficar: qualquer ativa que não seja ela nem uma
// das filhas dela (senão ela ficaria dentro de si mesma). Sem `id`: todas.
export function paisPossiveis(lista, id = null) {
  const proibidos = id ? new Set([id, ...descendentes(lista, id)]) : new Set()
  return montarArvore(lista).filter((x) => !proibidos.has(x.id))
}

export function proximaOrdem(lista, paiId) {
  const irmas = lista.filter((x) => paiDe(lista, x) === (paiId ?? null))
  return irmas.reduce((maior, x) => Math.max(maior, x.ordem), 0) + 1
}

// ── Formulário da atividade ──────────────────────────────────
export const TITULO_MAXIMO = 120

export function errosDaAtividade(dados) {
  const erros = {}
  const titulo = (dados.titulo ?? '').trim()
  if (!titulo) erros.titulo = 'Escreva o nome da atividade.'
  else if (titulo.length > TITULO_MAXIMO) erros.titulo = `Use até ${TITULO_MAXIMO} letras.`
  if (!dados.inicio) erros.inicio = 'Informe a data de início.'
  else if (!dataValida(dados.inicio)) erros.inicio = 'Data de início inválida.'
  if (!dados.fim) erros.fim = 'Informe a data de término.'
  else if (!dataValida(dados.fim)) erros.fim = 'Data de término inválida.'
  else if (dataValida(dados.inicio) && dados.fim < dados.inicio) erros.fim = 'O término não pode ser antes do início.'
  return erros
}

export const motivoParaNaoSalvarAtividade = (dados) => Object.values(errosDaAtividade(dados))[0] ?? null
