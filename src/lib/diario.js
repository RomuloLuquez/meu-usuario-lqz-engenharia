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

// ── Fotos ──────────────────────────────────────────────────────
// A foto é reduzida no aparelho antes de subir: lado maior até FOTO_LADO_MAXIMO, JPEG.
// Uma foto de celular (4 a 8 MB) vira algo perto de 300 KB, e o plano gratuito aguenta mais.
export const FOTO_LADO_MAXIMO = 1600
export const FOTO_QUALIDADE = 0.8
export const FOTO_TAMANHO_MAXIMO = 5 * 1024 * 1024 // o mesmo limite do bucket no banco

// Tamanho final mantendo a proporção. Foto menor que o limite fica como está.
export function tamanhoReduzido(largura, altura, ladoMaximo = FOTO_LADO_MAXIMO) {
  const maior = Math.max(largura, altura)
  if (maior <= ladoMaximo) return { largura, altura }
  const fator = ladoMaximo / maior
  return { largura: Math.round(largura * fator), altura: Math.round(altura * fator) }
}

// Onde o arquivo fica no bucket: <obra_id>/<AAAA-MM>/<id>.jpg. A pasta começa pela obra:
// é por ela que o banco decide quem pode enviar. dia é texto AAAA-MM-DD (formato.js).
export const caminhoDaFoto = (obraId, dia, id) => `${obraId}/${dia.slice(0, 7)}/${id}.jpg`

// Por que esta foto não pode ser enviada, ou null se pode.
export function motivoParaNaoEnviarFoto({ diarioId, tipo }) {
  if (!diarioId) return 'Salve o diário de hoje antes de pôr fotos.'
  if (!/^image\//.test(tipo ?? '')) return 'Escolha um arquivo de foto.'
  return null
}

// Erro do envio (bucket ou tabela) → frase em português.
export function mensagemDaFoto(erro) {
  if (!erro) return null
  const texto = `${erro.message ?? ''} ${erro.statusCode ?? ''}`
  if (erro.code === '42501' && !/row-level|permission denied/i.test(texto)) return erro.message
  if (erro.code === '42501' || /row-level|unauthorized|403/i.test(texto)) return 'Você não tem permissão para pôr foto nesta obra.'
  if (/too large|413|exceeded/i.test(texto)) return 'A foto ficou grande demais. Tente outra.'
  if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. A foto não foi enviada; confira a internet e tente de novo.'
  return 'Não foi possível enviar a foto. Tente de novo.'
}
