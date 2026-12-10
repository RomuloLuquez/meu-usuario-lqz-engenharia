// Formatação de dinheiro e datas. Regra pura: sem React, sem banco, sem window.
// Datas são sempre texto 'AAAA-MM-DD' (o tipo `date` do banco). Nunca use
// toISOString() para "hoje": ela vira UTC e, à noite no Brasil, pula um dia.

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho',
  'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const doisDigitos = (n) => String(n).padStart(2, '0')

export function paraData(iso) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export function paraIso(data) {
  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`
}

export const hojeIso = () => paraIso(new Date())

export function somarDias(iso, dias) {
  const d = paraData(iso)
  d.setDate(d.getDate() + dias)
  return paraIso(d)
}

// Quantos dias de `de` até `ate` (positivo se `ate` é depois).
export function diasEntre(de, ate) {
  return Math.round((paraData(ate) - paraData(de)) / 86400000)
}

// Segunda-feira da semana de `iso` (semana de segunda a domingo).
export function segundaDaSemana(iso) {
  const dia = paraData(iso).getDay()
  return somarDias(iso, dia === 0 ? -6 : 1 - dia)
}

export const centavos = (v) => Math.round(Number(v) * 100)
export const arredondar = (v) => centavos(v) / 100

export function reais(v) {
  return 'R$ ' + Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function dataBR(iso) {
  if (!iso) return '—'
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export function dataCurta(iso) {
  if (!iso) return '—'
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

export const diaDaSemana = (iso) => DIAS[paraData(iso).getDay()]

// 'Sábado, 6 de dezembro'
export function dataPorExtenso(iso) {
  const d = paraData(iso)
  return `${DIAS_LONGOS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`
}

// '2026-11' -> 'Novembro/2026'
export function mesDeReferencia(anoMes) {
  const [a, m] = anoMes.split('-').map(Number)
  return `${MESES[m - 1]}/${a}`
}

// Momento na hora LOCAL, como texto 'AAAA-MM-DDTHH:MM' (nunca toISOString, que vira UTC).
export const momentoLocal = (d) => `${paraIso(d)}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`

// 'AAAA-MM-DDTHH:MM' -> '24/05 14:18'
export function dataHoraCurta(momento) {
  if (!momento) return '—'
  const [data, hora] = momento.split('T')
  return `${dataCurta(data)} ${hora ?? ''}`.trim()
}
