// Regras de acesso (src/lib/acesso.js). Node puro.
import { cascaDoPerfil, rotuloDoPapel, errosDoCadastro, errosDoLogin, errosDaNovaSenha, mensagemDoLogin, mensagemDaConta } from '../src/lib/acesso.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

// Qual casca cada conta vê
conferir('sem conta vai para entrar', cascaDoPerfil(null), 'entrar')
conferir('pendente espera, mesmo sendo admin', cascaDoPerfil({ role: 'admin_master', status: 'pendente' }), 'aguardando')
conferir('bloqueado não entra', cascaDoPerfil({ role: 'gerente', status: 'bloqueado' }), 'bloqueado')
conferir('admin ativo vai para o app', cascaDoPerfil({ role: 'admin_master', status: 'ativo' }), 'app')
conferir('gerente ativo vai para o app', cascaDoPerfil({ role: 'gerente', status: 'ativo' }), 'app')
conferir('usuário ativo vai para o mesmo app', cascaDoPerfil({ role: 'usuario', status: 'ativo' }), 'app')
conferir('cliente ativo vai para o cliente', cascaDoPerfil({ role: 'cliente', status: 'ativo' }), 'cliente')
conferir('papel desconhecido não entra', cascaDoPerfil({ role: 'Gestor', status: 'ativo' }), 'aguardando')
conferir('rótulo do papel', rotuloDoPapel('admin_master'), 'Admin mestre')

// Formulários
conferir('cadastro vazio aponta os três campos', Object.keys(errosDoCadastro({})), ['nome', 'email', 'senha'])
conferir('cadastro com senhas diferentes', errosDoCadastro({ nome: 'Ana', email: 'ana@x.com', senha: '12345678', confirmacao: '1234567x' }), { confirmacao: 'As duas senhas não são iguais.' })
conferir('cadastro certo não tem erro', errosDoCadastro({ nome: 'Ana', email: ' ana@x.com ', senha: '12345678', confirmacao: '12345678' }), {})
conferir('login sem senha', errosDoLogin({ email: 'ana@x.com', senha: '' }), { senha: 'Escreva a sua senha.' })
conferir('login com e-mail inválido', Object.keys(errosDoLogin({ email: 'ana', senha: 'x' })), ['email'])
conferir('nova senha curta', Object.keys(errosDaNovaSenha({ senha: '123', confirmacao: '123' })), ['senha'])

// Mensagens do Supabase em português, nunca o texto técnico
conferir('credencial errada', mensagemDoLogin({ code: 'invalid_credentials', message: 'Invalid login credentials' }), 'E-mail ou senha errados.')
conferir('e-mail não confirmado', mensagemDoLogin({ message: 'Email not confirmed' }).startsWith('Falta confirmar'), true)
conferir('conta já existe', mensagemDoLogin({ code: 'user_already_exists' }).startsWith('Já existe'), true)
conferir('muitas tentativas', mensagemDoLogin({ status: 429, message: 'x' }).startsWith('Muitas'), true)
conferir('sem internet', mensagemDoLogin({ message: 'Failed to fetch' }).startsWith('Sem conexão'), true)
conferir('erro desconhecido não vaza texto técnico', mensagemDoLogin({ message: 'PGRST301 jwt expired' }), 'Não foi possível concluir agora. Tente de novo em instantes.')
conferir('sem erro, sem mensagem', mensagemDoLogin(null), null)

// Erros da tela Equipe
conferir('recusa do gatilho passa em português', mensagemDaConta({ code: '42501', message: 'Ninguém muda o próprio papel, situação ou módulos.' }), 'Ninguém muda o próprio papel, situação ou módulos.')
conferir('falta de GRANT não vaza inglês', mensagemDaConta({ code: '42501', message: 'permission denied for table profiles' }), 'Você não tem permissão para fazer isso.')
conferir('regra de linha (RLS) não vaza inglês', mensagemDaConta({ code: '42501', message: 'new row violates row-level security policy for table "membros"' }), 'Você não tem permissão para fazer isso.')
conferir('CHECK recusado', mensagemDaConta({ code: '23514', message: 'violates check' }), 'Papel ou situação inválidos.')
conferir('sem internet na Equipe', mensagemDaConta({ message: 'TypeError: Failed to fetch' }).startsWith('Sem conexão'), true)

console.log(`${ok}/${tot} — acesso`)
process.exit(ok === tot ? 0 : 1)
