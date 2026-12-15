// Cadastro de obra (src/lib/obras.js) e de fornecedor (src/lib/fornecedores.js). Node puro.
import { normalizarObra, errosDaObra } from '../src/lib/obras.js'
import { errosDoFornecedor, normalizarFornecedor, formatarDocumento, formatarTelefone } from '../src/lib/fornecedores.js'
import { TIPOS_OBRA, SITUACOES_OBRA } from '../src/lib/situacoes.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}
const campos = (e) => Object.keys(e).sort()

// ── Obra ──
const listas = { tipos: TIPOS_OBRA, situacoes: SITUACOES_OBRA }
const boa = { codigo: ' casa01 ', nome: '  Casa   Jardim ', tipo: 'Apartamento', contratante: 'Fulano Fictício', endereco: '  ', data_inicio: '2027-01-10', data_prevista_termino: '' }
conferir('normaliza: código em maiúsculas, espaços e vazios', normalizarObra(boa),
  { codigo: 'CASA01', nome: 'Casa Jardim', tipo: 'Apartamento', situacao: 'Em andamento', contratante: 'Fulano Fictício', endereco: null, data_inicio: '2027-01-10', data_prevista_termino: null })
conferir('obra completa não tem erro', errosDaObra(boa, listas), {})
conferir('vazia: código, nome, tipo e contratante', campos(errosDaObra({}, listas)), ['codigo', 'contratante', 'nome', 'tipo'])
conferir('só espaços conta como vazio', campos(errosDaObra({ ...boa, nome: '   ' }, listas)), ['nome'])
conferir('código com espaço no meio é recusado', campos(errosDaObra({ ...boa, codigo: 'CASA 01' }, listas)), ['codigo'])
conferir('código com acento é recusado', campos(errosDaObra({ ...boa, codigo: 'PRAÇA1' }, listas)), ['codigo'])
conferir('código longo demais', campos(errosDaObra({ ...boa, codigo: 'A'.repeat(21) }, listas)), ['codigo'])
conferir('código repetido (sem olhar maiúscula)', errosDaObra(boa, { ...listas, outras: [{ id: 'x', codigo: 'Casa01' }] }).codigo, 'Já existe uma obra com este código.')
conferir('a própria obra não conta como repetida', errosDaObra(boa, { ...listas, outras: [{ id: 'x', codigo: 'CASA01' }], idProprio: 'x' }), {})
conferir('tipo fora da lista', campos(errosDaObra({ ...boa, tipo: 'Galpão' }, listas)), ['tipo'])
conferir('situação fora da lista (texto do banco)', campos(errosDaObra({ ...boa, situacao: 'Parada' }, listas)), ['situacao'])
conferir('entrega antes do início', campos(errosDaObra({ ...boa, data_prevista_termino: '2027-01-09' }, listas)), ['data_prevista_termino'])
conferir('entrega no mesmo dia do início vale', errosDaObra({ ...boa, data_prevista_termino: '2027-01-10' }, listas), {})

// ── Fornecedor ──
conferir('CNPJ com máscara', formatarDocumento('12345678000190'), '12.345.678/0001-90')
conferir('CPF com máscara', formatarDocumento('123.456.789-01'), '123.456.789-01')
conferir('celular com máscara', formatarTelefone('11987654321'), '(11) 98765-4321')
conferir('fixo com máscara', formatarTelefone('(11) 3456 7890'), '(11) 3456-7890')
conferir('normaliza fornecedor', normalizarFornecedor({ nome: ' Tintas  Azul ', documento: '', telefone: '1134567890', email: ' Venda@Azul.COM ' }),
  { nome: 'Tintas Azul', documento: null, telefone: '(11) 3456-7890', email: 'venda@azul.com' })
conferir('só o nome basta', errosDoFornecedor({ nome: 'Tintas Azul' }), {})
conferir('sem nome', campos(errosDoFornecedor({ nome: '  ' })), ['nome'])
conferir('documento com tamanho errado', campos(errosDoFornecedor({ nome: 'X', documento: '123' })), ['documento'])
conferir('telefone sem DDD', campos(errosDoFornecedor({ nome: 'X', telefone: '98765-4321' })), ['telefone'])
conferir('e-mail inválido', campos(errosDoFornecedor({ nome: 'X', email: 'venda@azul' })), ['email'])
const outros = [{ id: 'a', nome: 'Tintas Azul' }]
conferir('nome repetido (maiúscula e acento não contam)', campos(errosDoFornecedor({ nome: 'TINTAS AZUL' }, { outros })), ['nome'])
conferir('editar o próprio sem mudar o nome', errosDoFornecedor({ nome: 'Tintas Azul' }, { outros, idProprio: 'a' }), {})

console.log(`cadastros: ${ok}/${tot}`)
if (ok !== tot) process.exit(1)
