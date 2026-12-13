// Regras do diário de campo. Regra pura: sem banco, sem tela.
import { CLIMAS } from './situacoes.js'

const efetivoValido = (n) => Number.isInteger(n) && n >= 0

// Por que este diário não pode ser salvo (texto para a pessoa), ou null se pode.
export function motivoParaNaoSalvarDiario(dados) {
  if (!CLIMAS.includes(dados?.clima)) return 'Escolha o clima do dia.'
  if (!efetivoValido(dados.efetivo_proprio) || !efetivoValido(dados.efetivo_terceiros)) {
    return 'O efetivo precisa ser um número inteiro, zero ou mais.'
  }
  if (!dados.atividades?.trim()) return 'Escreva as atividades do dia.'
  return null
}

// Erro do banco ao gravar o diário → frase em português.
export function mensagemDoDiario(erro) {
  if (!erro) return null
  const texto = erro.message ?? ''
  if (erro.code === '23505') return 'Já existe um diário deste dia nesta obra. Recarregue a tela para ver e editar.'
  if (erro.code === '42501') return 'Você não tem permissão para lançar diário nesta obra.'
  if (erro.code === '23514') return 'Clima ou efetivo inválidos.'
  if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. O diário não foi salvo; confira a internet e tente de novo.'
  return 'Não foi possível salvar o diário. Nada foi gravado; tente de novo.'
}
