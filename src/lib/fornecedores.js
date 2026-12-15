// Cadastro de fornecedores (compartilhado entre as obras). Regra pura.

const soDigitos = (t) => (t ?? '').replace(/\D/g, '')
const limpo = (t) => (t ?? '').replace(/\s+/g, ' ').trim()

// CPF (11 dígitos) ou CNPJ (14) com a máscara de sempre; outro tamanho volta como foi digitado.
export function formatarDocumento(texto) {
  const d = soDigitos(texto)
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
  return limpo(texto)
}

// Telefone com DDD: fixo (10 dígitos) ou celular (11).
export function formatarTelefone(texto) {
  const d = soDigitos(texto)
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3')
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3')
  return limpo(texto)
}

export function normalizarFornecedor(f) {
  return {
    nome: limpo(f.nome),
    documento: formatarDocumento(f.documento) || null,
    telefone: formatarTelefone(f.telefone) || null,
    email: limpo(f.email).toLowerCase() || null,
  }
}

// Erros campo a campo ({} = pode gravar). Nome repetido (sem diferenciar maiúscula) é recusado,
// para o mesmo fornecedor não entrar duas vezes. `idProprio`: o que está sendo editado.
export function errosDoFornecedor(dados, { outros = [], idProprio = null } = {}) {
  const f = normalizarFornecedor(dados)
  const erros = {}
  const igual = (a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }) === 0
  if (!f.nome) erros.nome = 'Dê o nome do fornecedor.'
  else if (outros.some((x) => x.id !== idProprio && igual(limpo(x.nome), f.nome))) erros.nome = 'Já existe um fornecedor com este nome.'
  const doc = soDigitos(dados.documento)
  if (f.documento && doc.length !== 11 && doc.length !== 14) erros.documento = 'CNPJ tem 14 números; CPF, 11.'
  const tel = soDigitos(dados.telefone)
  if (f.telefone && tel.length !== 10 && tel.length !== 11) erros.telefone = 'Telefone com DDD: 10 ou 11 números.'
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) erros.email = 'E-mail inválido.'
  return erros
}
