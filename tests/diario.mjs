// Regras do diário (src/lib/diario.js). Node puro.
import { motivoParaNaoSalvarDiario, mensagemDoDiario, tamanhoReduzido, caminhoDaFoto, motivoParaNaoEnviarFoto, mensagemDaFoto } from '../src/lib/diario.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}
const bom = { clima: 'Sol', efetivo_proprio: 3, efetivo_terceiros: 0, atividades: 'Pintura da sala' }
conferir('diário completo passa', motivoParaNaoSalvarDiario(bom), null)
conferir('atividades só com espaço', motivoParaNaoSalvarDiario({ ...bom, atividades: '   ' }), 'Escreva as atividades do dia.')
conferir('clima fora da lista do banco', motivoParaNaoSalvarDiario({ ...bom, clima: 'Garoa' }), 'Escolha o clima do dia.')
conferir('efetivo negativo', motivoParaNaoSalvarDiario({ ...bom, efetivo_terceiros: -1 }), 'O efetivo precisa ser um número inteiro, zero ou mais.')
conferir('efetivo quebrado', motivoParaNaoSalvarDiario({ ...bom, efetivo_proprio: 1.5 }), 'O efetivo precisa ser um número inteiro, zero ou mais.')
conferir('diário repetido no mesmo dia', mensagemDoDiario({ code: '23505', message: 'duplicate key' }), 'Já existe um diário deste dia nesta obra. Recarregue a tela para ver e editar.')
conferir('regra de linha não vaza inglês', mensagemDoDiario({ code: '42501', message: 'new row violates row-level security policy' }), 'Você não tem permissão para lançar diário nesta obra.')
conferir('sem internet', mensagemDoDiario({ message: 'TypeError: Failed to fetch' }), 'Sem conexão com o servidor. O diário não foi salvo; confira a internet e tente de novo.')
conferir('foto deitada de celular reduz mantendo proporção', tamanhoReduzido(4000, 3000), { largura: 1600, altura: 1200 })
conferir('foto em pé reduz pelo lado maior', tamanhoReduzido(3000, 4000), { largura: 1200, altura: 1600 })
conferir('foto pequena fica como está', tamanhoReduzido(800, 600), { largura: 800, altura: 600 })
conferir('caminho começa pela obra e separa por mês', caminhoDaFoto('obra-1', '2026-12-13', 'abc'), 'obra-1/2026-12/abc.jpg')
conferir('foto sem diário salvo', motivoParaNaoEnviarFoto({ diarioId: null, tipo: 'image/jpeg' }), 'Salve o diário de hoje antes de pôr fotos.')
conferir('arquivo que não é foto', motivoParaNaoEnviarFoto({ diarioId: 'd1', tipo: 'application/pdf' }), 'Escolha um arquivo de foto.')
conferir('foto boa passa', motivoParaNaoEnviarFoto({ diarioId: 'd1', tipo: 'image/heic' }), null)
conferir('recusa do bucket em português', mensagemDaFoto({ message: 'new row violates row-level security policy', statusCode: '403' }), 'Você não tem permissão para pôr foto nesta obra.')
conferir('mensagem do gatilho passa como está', mensagemDaFoto({ code: '42501', message: 'Só o Admin mestre e o Gerente liberam foto para o cliente.' }), 'Só o Admin mestre e o Gerente liberam foto para o cliente.')
console.log(`${ok}/${tot} — diario`)
process.exit(ok === tot ? 0 : 1)
