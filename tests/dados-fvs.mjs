// FVS pela camada de dados (src/lib/dados.js, lendo o mock). Node puro.
// Confere obra certa, cópia do modelo, NC junto com o item e trava da vistoria concluída.
import {
  definirObraAtual, listarModelosFvs, salvarModeloFvs, listarVistoriasFvs, criarVistoriaFvs, responderItemFvs,
  registrarNaoConformidade, finalizarVistoriaFvs, listarNaoConformidades, moverNaoConformidade,
} from '../src/lib/dados.js'
import { hojeIso } from '../src/lib/formato.js'

let ok = 0
let tot = 0
function conferir(descricao, real, esperado) {
  tot++
  if (JSON.stringify(real) === JSON.stringify(esperado)) ok++
  else console.log(`  ✗ ${descricao}\n     esperado: ${JSON.stringify(esperado)}\n     veio:     ${JSON.stringify(real)}`)
}
const HOJE = hojeIso()

definirObraAtual(null)
conferir('sem obra: vistorias recusam', (await listarVistoriasFvs()).erro, 'Nenhuma obra escolhida.')
conferir('sem obra: modelos aparecem (cadastro compartilhado)', (await listarModelosFvs()).data.length, 2)

definirObraAtual('o-emlr')
conferir('escola vê as 2 vistorias dela', (await listarVistoriasFvs()).data.map((v) => v.obra_id), ['o-emlr', 'o-emlr'])
conferir('escola vê as 4 NCs, com ambiente', (await listarNaoConformidades()).data.map((n) => [n.codigo, n.ambiente !== null]),
  [['NC-001', true], ['NC-002', true], ['NC-003', true], ['NC-004', true]])
conferir('concluída não aceita resposta', (await responderItemFvs('vf1', 'fi-10', 'OK')).erro, 'Vistoria concluída: não muda mais.')
conferir('item com NC não vira OK', (await responderItemFvs('vf2', 'fr-4', 'OK')).erro, 'Este item tem a NC-003. Trate pela lista de não conformidades.')
conferir('com item pendente não finaliza', (await finalizarVistoriaFvs('vf2')).erro, 'Faltam 2 itens para verificar.')

definirObraAtual('o-apto302')
conferir('apartamento não tem vistoria', (await listarVistoriasFvs()).data, [])
conferir('apartamento não mexe na vistoria da escola', (await responderItemFvs('vf2', 'fr-5', 'OK')).erro, 'Vistoria não encontrada nesta obra.')
conferir('nem nas NCs da escola', (await moverNaoConformidade('nc4', 'Encaminhada', {}, 'u-ricardo')).erro, 'Não conformidade não encontrada nesta obra.')

const v = (await criarVistoriaFvs({ modelo_id: 'fvs-ceram', ambiente: ' Banheiro social ', data: HOJE }, 'u-josue')).data
conferir('vistoria nova: em andamento, sem resposta, com o inspetor', [v.situacao, v.ambiente, v.inspetor, Object.keys(v.respostas).length, v.modelo_versao],
  ['Em andamento', 'Banheiro social', 'Josué Pereira', 0, 2])
conferir('sem ambiente: recusa', (await criarVistoriaFvs({ modelo_id: 'fvs-ceram', ambiente: '', data: HOJE }, 'u-josue')).erro, 'Diga o ambiente (ex.: Banheiro social · Térreo).')

for (const id of ['fr-1', 'fr-2', 'fr-3', 'fr-5', 'fr-6']) await responderItemFvs(v.id, id, 'OK')
await responderItemFvs(v.id, 'fr-7', 'N.A.')
conferir('NC pelo botão simples: recusa', (await responderItemFvs(v.id, 'fr-4', 'NC')).erro, 'Para marcar NC, descreva a não conformidade.')
conferir('NC sem descrição: recusa', (await registrarNaoConformidade(v.id, 'fr-4', { descricao: '', severidade: 'Alta', responsavel: 'X' }, 'u-josue')).erro, 'Descreva o problema encontrado.')
const r = (await registrarNaoConformidade(v.id, 'fr-4', { descricao: 'AC-I no lugar de AC-III', severidade: 'Alta', responsavel: 'Josué Pereira', fotos: ['blob:1'] }, 'u-josue')).data
conferir('NC numerada por obra (apto começa em NC-001), item vira NC', [r.nc.codigo, r.nc.situacao, r.vistoria.respostas['fr-4'], r.nc.timeline[0].por], ['NC-001', 'Aberta', 'NC', 'Josué Pereira'])
conferir('mesmo item não abre duas NCs', (await registrarNaoConformidade(v.id, 'fr-4', { descricao: 'de novo', severidade: 'Baixa', responsavel: 'X' }, 'u-josue')).erro, 'Este item já tem uma não conformidade.')

const fim = (await finalizarVistoriaFvs(v.id)).data
conferir('tudo respondido: conclui com a data de hoje', [fim.situacao, fim.data_conclusao], ['Concluída', HOJE])

// Mudar o modelo depois não mexe na vistoria feita (ela guardou a cópia).
const modelo = (await listarModelosFvs()).data.find((m) => m.id === 'fvs-ceram')
const editado = (await salvarModeloFvs({ ...modelo, grupos: [...modelo.grupos, { nome: 'Proteção e acabamento', itens: [{ id: 'novo-1', titulo: 'Limpeza final' }] }] })).data
conferir('editar o modelo sobe a versão e dá id ao item novo', [editado.versao, editado.grupos[2].itens[0].id.startsWith('fi-')], [3, true])
conferir('a vistoria feita continua com 7 itens', (await listarVistoriasFvs()).data[0].grupos.flatMap((g) => g.itens).length, 7)
conferir('salvar sem mudar não sobe versão', (await salvarModeloFvs({ ...editado })).data.versao, 3)
const novo = (await salvarModeloFvs({ nome: 'Contrapiso', categoria: 'Estrutura', grupos: [{ nome: 'Execução', itens: [{ titulo: 'Nível conferido' }] }] })).data
conferir('modelo novo ganha o próximo código', [novo.codigo, novo.versao], ['FVS-03', 1])

// Fluxo da NC
const id = r.nc.id
conferir('Aberta não fecha direto', (await moverNaoConformidade(id, 'Fechada', {}, 'u-ricardo')).erro, 'De "Aberta" não dá para ir para "Fechada".')
await moverNaoConformidade(id, 'Encaminhada', {}, 'u-ricardo')
await moverNaoConformidade(id, 'Corrigida', {}, 'u-josue')
conferir('reprovar sem motivo: recusa', (await moverNaoConformidade(id, 'Encaminhada', { motivo: '' }, 'u-ricardo')).erro, 'Diga por que a correção foi reprovada.')
await moverNaoConformidade(id, 'Encaminhada', { motivo: 'ainda com AC-I' }, 'u-ricardo')
await moverNaoConformidade(id, 'Corrigida', {}, 'u-josue')
const fechada = (await moverNaoConformidade(id, 'Fechada', {}, 'u-ricardo')).data
conferir('timeline guarda cada passo, com quem fez', fechada.timeline.map((t) => `${t.situacao} · ${t.por}`), [
  'Aberta · Josué Pereira', 'Encaminhada · Ricardo Alves', 'Corrigida · Josué Pereira', 'Encaminhada · Ricardo Alves',
  'Corrigida · Josué Pereira', 'Fechada · Ricardo Alves'])
conferir('reprovação fica escrita', fechada.timeline[3].texto, 'Reprovada: ainda com AC-I. Volta para correção')
conferir('fechada guarda a data', fechada.data_fechamento, HOJE)

definirObraAtual('o-emlr')
conferir('a escola continua com as 4 NCs dela', (await listarNaoConformidades()).data.length, 4)

console.log(`${ok}/${tot} — dados da fvs`)
process.exit(ok === tot ? 0 : 1)
