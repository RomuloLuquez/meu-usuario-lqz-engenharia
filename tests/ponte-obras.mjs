// Ponte provisória entre as obras do banco e as do exemplo (src/lib/obras.js). Node puro.
import { ponteDasObras } from '../src/lib/obras.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}
const exemplo = [{ id: 'o-apto302', codigo: 'APTO302' }, { id: 'o-emlr', codigo: 'EMLR' }]
const doBanco = [{ id: 'uuid-1', codigo: 'EMLR' }, { id: 'uuid-2', codigo: 'APTO302' }, { id: 'uuid-3', codigo: 'NOVA' }]
const ponte = ponteDasObras(doBanco, exemplo)
conferir('liga pelo código, não pela ordem', [ponte.get('uuid-1'), ponte.get('uuid-2')], ['o-emlr', 'o-apto302'])
conferir('obra nova do banco fica sem par', ponte.has('uuid-3'), false)
conferir('sem obras, ponte vazia', ponteDasObras(null, exemplo).size, 0)
console.log(`${ok}/${tot} — ponte-obras`)
process.exit(ok === tot ? 0 : 1)
