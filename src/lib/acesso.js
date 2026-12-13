// Regras de acesso: qual casca cada conta vê e como falar os erros do login.
// Regra pura, sem React nem banco.
import { PAPEIS, ROTULOS_PAPEL } from './situacoes.js'

// Qual tela a pessoa vê depois de entrar.
// 'entrar' sem conta; 'aguardando' e 'bloqueado' não entram no app.
export function cascaDoPerfil(perfil) {
  if (!perfil) return 'entrar'
  if (perfil.status === 'bloqueado') return 'bloqueado'
  if (perfil.status !== 'ativo') return 'aguardando'
  // Admin mestre, Gerente e Usuário: a mesma casca; o que cada um vê sai dos módulos.
  if (['admin_master', 'gerente', 'usuario'].includes(perfil.role)) return 'app'
  if (perfil.role === 'cliente') return 'cliente'
  return 'aguardando'
}

// Admin mestre e Gerente veem todas as obras; o resto, só as de `membros`.
// O que cada um pode fazer está em permissoes.js.
export const ehGestao = (perfil) => perfil?.role === 'admin_master' || perfil?.role === 'gerente'

export const rotuloDoPapel = (role) => ROTULOS_PAPEL[PAPEIS.indexOf(role)] ?? role

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const SENHA_MINIMA = 8

export function errosDoCadastro({ nome, email, senha, confirmacao }) {
  const erros = {}
  if (!nome?.trim()) erros.nome = 'Escreva o seu nome.'
  if (!EMAIL.test(email?.trim() ?? '')) erros.email = 'Escreva um e-mail válido, como nome@empresa.com.'
  if ((senha ?? '').length < SENHA_MINIMA) erros.senha = `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`
  else if (senha !== confirmacao) erros.confirmacao = 'As duas senhas não são iguais.'
  return erros
}

export function errosDoLogin({ email, senha }) {
  const erros = {}
  if (!EMAIL.test(email?.trim() ?? '')) erros.email = 'Escreva um e-mail válido.'
  if (!senha) erros.senha = 'Escreva a sua senha.'
  return erros
}

export function errosDaNovaSenha({ senha, confirmacao }) {
  if ((senha ?? '').length < SENHA_MINIMA) return { senha: `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.` }
  if (senha !== confirmacao) return { confirmacao: 'As duas senhas não são iguais.' }
  return {}
}

// Erro do Supabase Auth -> frase em português. Nunca devolve o texto técnico.
export function mensagemDoLogin(erro) {
  if (!erro) return null
  const codigo = erro.code ?? ''
  const texto = (erro.message ?? '').toLowerCase()
  if (codigo === 'invalid_credentials' || texto.includes('invalid login')) return 'E-mail ou senha errados.'
  if (codigo === 'email_not_confirmed' || texto.includes('not confirmed')) return 'Falta confirmar o e-mail: abra o link que enviamos para a sua caixa de entrada.'
  if (codigo === 'user_already_exists' || codigo === 'email_exists' || texto.includes('already registered')) return 'Já existe uma conta com este e-mail. Use "Entrar" ou "Esqueci minha senha".'
  if (codigo === 'weak_password' || texto.includes('password should')) return `Senha fraca: use pelo menos ${SENHA_MINIMA} caracteres, misturando letras e números.`
  if (codigo === 'same_password') return 'A nova senha precisa ser diferente da atual.'
  if (codigo.includes('rate_limit') || texto.includes('rate limit') || erro.status === 429) return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.'
  if (codigo === 'signup_disabled') return 'O cadastro está fechado. Peça ao administrador para criar a sua conta.'
  if (texto.includes('fetch') || texto.includes('network')) return 'Sem conexão com o servidor. Confira a internet e tente de novo.'
  return 'Não foi possível concluir agora. Tente de novo em instantes.'
}

// Erro ao mudar uma conta (tela Equipe) -> frase em português.
// As recusas do nosso gatilho (42501 com texto próprio) já vêm em português e passam como estão.
export function mensagemDaConta(erro) {
  if (!erro) return null
  const texto = erro.message ?? ''
  if (erro.code === '42501') return /permission denied/i.test(texto) ? 'Você não tem permissão para mudar esta conta.' : texto
  if (erro.code === '23514') return 'Papel ou situação inválidos.'
  if (/fetch|network/i.test(texto)) return 'Sem conexão com o servidor. Nada foi mudado; confira a internet e tente de novo.'
  return 'Não foi possível salvar agora. Nada foi mudado; tente de novo em instantes.'
}
