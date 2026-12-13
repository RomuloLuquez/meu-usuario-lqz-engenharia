// Regras do diário (src/lib/diario.js). Node puro.
import { motivoParaNaoSalvarDiario, mensagemDoDiario } from '../src/lib/diario.js'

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
console.log(`${ok}/${tot} — diario`)
process.exit(ok === tot ? 0 : 1)
