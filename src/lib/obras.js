// Regras da obra escolhida e dos alertas de campo. Regra pura.
import { diasEntre } from './formato.js'

// Chave do localStorage onde fica a última obra escolhida. Leva o id da pessoa:
// duas pessoas no mesmo aparelho não herdam a escolha uma da outra.
export const chaveObraEscolhida = (usuarioId) => `obra-em-dia:obra-escolhida:${usuarioId}`

// Qual obra abre quando o app liga.
// 1. A que estava escolhida da última vez, se a pessoa ainda tem acesso a ela.
// 2. Senão, a primeira Em andamento.
// 3. Senão, a primeira da lista. Sem obra nenhuma: null.
export function escolherObraInicial(obras, idSalvo) {
  if (!obras || obras.length === 0) return null
  if (idSalvo && obras.some((o) => o.id === idSalvo)) return idSalvo
  const emAndamento = obras.find((o) => o.situacao === 'Em andamento')
  return (emAndamento ?? obras[0]).id
}

// Locação: 'vencida' se já passou da data, 'vencendo' se faltam até 3 dias.
export const DIAS_AVISO_LOCACAO = 3
export function alertaDeDevolucao(equipamento, hoje) {
  if (equipamento.origem !== 'Locado' || !equipamento.devolver_ate) return null
  if (equipamento.situacao === 'Devolvido') return null
  const faltam = diasEntre(hoje, equipamento.devolver_ate)
  if (faltam < 0) return 'vencida'
  if (faltam <= DIAS_AVISO_LOCACAO) return 'vencendo'
  return null
}

// % previsto para hoje de um serviço do cronograma (0 a 100), pela linha reta
// entre o início e o fim previstos. Usado para dizer se está atrasado.
export function previstoParaHoje(servico, hoje) {
  if (!servico.inicio_previsto || !servico.fim_previsto) return null
  const total = diasEntre(servico.inicio_previsto, servico.fim_previsto)
  const passados = diasEntre(servico.inicio_previsto, hoje)
  if (passados <= 0) return 0
  if (total <= 0 || passados >= total) return 100
  return Math.round((passados / total) * 100)
}

export function servicoAtrasado(servico, hoje) {
  const previsto = previstoParaHoje(servico, hoje)
  return previsto !== null && servico.percentual_realizado < previsto
}

// Ponte provisória da Fase 4: as obras vêm do banco, mas os módulos que ainda leem o
// exemplo guardam a obra pelo id do exemplo. Liga as duas pelo código (APTO302, EMLR).
// Devolve um Map id do banco -> id do exemplo. Sai junto com o mockData.
export function ponteDasObras(obrasDoBanco, obrasDoExemplo) {
  const porCodigo = new Map((obrasDoExemplo ?? []).map((o) => [o.codigo, o.id]))
  return new Map((obrasDoBanco ?? []).filter((o) => porCodigo.has(o.codigo)).map((o) => [o.id, porCodigo.get(o.codigo)]))
}
