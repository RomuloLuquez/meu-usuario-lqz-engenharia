// Mensagens de erro do banco (src/lib/erros.js). Node puro: `node tests/erros.mjs`.
import { mensagemDoBanco } from '../src/lib/erros.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}

conferir('sem erro, sem mensagem', mensagemDoBanco(null), null)
conferir('RLS vira frase de permissão', mensagemDoBanco({ code: '42501', message: 'new row violates row-level security policy for table "pedidos"' }), 'Você não tem permissão para fazer isso nesta obra.')
conferir('tabela sem permissão também', mensagemDoBanco({ code: '42501', message: 'permission denied for table movimentos' }), 'Você não tem permissão para fazer isso nesta obra.')
conferir('trava nossa (42501) passa o texto', mensagemDoBanco({ code: '42501', message: 'O pedido não muda de obra nem de material.' }), 'O pedido não muda de obra nem de material.')
conferir('trava nossa (23514) passa o texto', mensagemDoBanco({ code: '23514', message: 'A baixa passa do saldo do almoxarifado.' }), 'A baixa passa do saldo do almoxarifado.')
conferir('CHECK em inglês não aparece', mensagemDoBanco({ code: '23514', message: 'new row for relation "pedidos" violates check constraint "x"' }), 'Algum campo está com valor inválido. Confira e tente de novo.')
conferir('chave estrangeira usa a frase pedida',
  mensagemDoBanco({ code: '23503', message: 'insert or update on table "pedidos" violates foreign key constraint' }, { naoExiste: 'Material não está no catálogo.' }),
  'Material não está no catálogo.')
conferir('chave estrangeira sem frase: padrão', mensagemDoBanco({ code: '23503', message: 'violates foreign key constraint' }), 'O registro escolhido não existe mais. Recarregue a tela.')
conferir('sem internet', mensagemDoBanco({ message: 'TypeError: Failed to fetch' }).startsWith('Sem conexão'), true)
conferir('outro erro: genérico', mensagemDoBanco({ code: 'XX000', message: 'boom' }), 'Não foi possível gravar. Nada foi gravado; tente de novo.')

console.log(`${ok}/${tot} — erros`)
process.exit(ok === tot ? 0 : 1)
