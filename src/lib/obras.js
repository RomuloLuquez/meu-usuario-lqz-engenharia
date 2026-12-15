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

// ── Cadastro da obra ──────────────────────────────────────────
// O que vai para o banco: textos sem espaço sobrando, código em maiúsculas, vazio vira nulo.
const limpo = (t) => (t ?? '').replace(/\s+/g, ' ').trim()
export function normalizarObra(d) {
  return {
    codigo: limpo(d.codigo).toUpperCase(),
    nome: limpo(d.nome),
    tipo: d.tipo,
    situacao: d.situacao || 'Em andamento',
    contratante: limpo(d.contratante),
    endereco: limpo(d.endereco) || null,
    data_inicio: d.data_inicio || null,
    data_prevista_termino: d.data_prevista_termino || null,
  }
}

// Erros campo a campo ({} = pode gravar). `outras`: as obras que já existem (para não repetir o código);
// `idProprio`: a obra que está sendo editada, que não conta como repetida.
const DATA = /^\d{4}-\d{2}-\d{2}$/
export function errosDaObra(dados, { tipos, situacoes, outras = [], idProprio = null }) {
  const o = normalizarObra(dados)
  const erros = {}
  if (!o.codigo) erros.codigo = 'Dê um código curto para a obra (ex.: APTO302).'
  else if (o.codigo.length > 20) erros.codigo = 'O código tem no máximo 20 letras ou números.'
  else if (!/^[A-Z0-9][A-Z0-9-]*$/.test(o.codigo)) erros.codigo = 'Use só letras, números e hífen, sem espaço nem acento.'
  else if (outras.some((x) => x.id !== idProprio && x.codigo?.toUpperCase() === o.codigo)) erros.codigo = 'Já existe uma obra com este código.'
  if (!o.nome) erros.nome = 'Dê o nome da obra.'
  if (!tipos.includes(o.tipo)) erros.tipo = 'Escolha o tipo da obra.'
  if (!situacoes.includes(o.situacao)) erros.situacao = 'Escolha a situação.'
  if (!o.contratante) erros.contratante = 'Diga quem contratou a obra.'
  if (o.data_inicio && !DATA.test(o.data_inicio)) erros.data_inicio = 'Data inválida.'
  if (o.data_prevista_termino && !DATA.test(o.data_prevista_termino)) erros.data_prevista_termino = 'Data inválida.'
  else if (o.data_inicio && o.data_prevista_termino && o.data_prevista_termino < o.data_inicio) {
    erros.data_prevista_termino = 'A entrega não pode ser antes do início.'
  }
  return erros
}
