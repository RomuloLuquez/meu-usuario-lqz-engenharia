// Erro do banco ao gravar → frase para a tela. Regra pura.
// As travas do banco (gatilhos) já falam português; a RLS, as regras CHECK e as chaves não.
// `naoExiste`: a frase para quando a linha apontada não existe (chave estrangeira, 23503).
export function mensagemDoBanco(erro, { naoExiste = 'O registro escolhido não existe mais. Recarregue a tela.' } = {}) {
  if (!erro) return null
  const texto = erro.message ?? ''
  if (erro.code === '42501' && /permission denied|row-level security/i.test(texto)) return 'Você não tem permissão para fazer isso nesta obra.'
  if (erro.code === '23514' && /check constraint/i.test(texto)) return 'Algum campo está com valor inválido. Confira e tente de novo.'
  if (erro.code === '23503' && /foreign key/i.test(texto)) return naoExiste
  if (['23514', '42501', '23503'].includes(erro.code)) return texto
  if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. Nada foi gravado; confira a internet e tente de novo.'
  return 'Não foi possível gravar. Nada foi gravado; tente de novo.'
}
