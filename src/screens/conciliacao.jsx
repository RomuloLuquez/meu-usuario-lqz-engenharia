// Conciliação — pagamentos x notas fiscais da obra escolhida.
// Clicar num pagamento sobe as notas do mesmo fornecedor (Sugestão).
import { pode } from '../lib/permissoes'
import { useState } from 'react'
import { listarPagamentos, listarNotas, resumoDaConciliacao, vincular, dispensarNota } from '../lib/dados'
import { ordenarNotas, valorSugeridoDoVinculo, diasSemNota } from '../lib/conciliacao'
import { dataBR, hojeIso, reais } from '../lib/formato'
import { Cabecalho, Numero, Bloco, Etiqueta, Carregando, Erro, Vazio, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'

export function Conciliacao({ goto, avisar, perfil }) {
  const podeDispensar = pode('pagamentos.dispensar_nota', perfil)
  const podePagamento = pode('pagamentos.criar', perfil)
  const podeNota = pode('notas.criar', perfil)
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    resumo: resumoDaConciliacao(),
    pagamentos: listarPagamentos({ soPendentes: true }),
    notas: listarNotas({ soPendentes: true }),
  }))
  const [pagId, setPagId] = useState(null)
  const [notaId, setNotaId] = useState(null)
  const [aba, setAba] = useState('pag')
  const [valor, setValor] = useState('')
  const [dispensando, setDispensando] = useState(false)
  const [motivo, setMotivo] = useState('')

  const cabecalho = (
    <Cabecalho titulo="Conciliação" sub="Pagamentos e notas fiscais desta obra"
      acao={podePagamento && <button type="button" className="acao-topo" onClick={() => goto('novo-pagamento')}><Icon nome="mais1" /> Pagamento</button>} />
  )
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  const { resumo, pagamentos, notas } = data
  const pag = pagamentos.find((p) => p.id === pagId) ?? null
  const notasOrdenadas = ordenarNotas(notas, pag)
  const nota = notas.find((n) => n.id === notaId) ?? null
  const hoje = hojeIso()

  function escolherPagamento(p) {
    const novo = p.id === pagId ? null : p
    setPagId(novo?.id ?? null); setNotaId(null); setDispensando(false)
    if (novo) setAba('nota')
  }
  function escolherNota(n) {
    const nova = n.id === notaId ? null : n
    setNotaId(nova?.id ?? null)
    if (nova && pag) setValor(String(valorSugeridoDoVinculo(pag, nova)).replace('.', ','))
  }
  function limpar() { setPagId(null); setNotaId(null); setValor(''); setDispensando(false); setMotivo('') }

  async function confirmarVinculo() {
    const { erro } = await vincular(pagId, notaId, Number(valor.replace(/\./g, '').replace(',', '.')))
    if (erro) { avisar(erro); return }
    avisar('Vínculo gravado'); limpar(); recarregar()
  }
  async function confirmarDispensa() {
    const { erro } = await dispensarNota(pagId, motivo)
    if (erro) { avisar(erro); return }
    avisar('Pagamento dispensado de nota'); limpar(); recarregar()
  }

  const tudoEmDia = pagamentos.length === 0 && notas.length === 0

  return (
    <>
      {cabecalho}
      <div className="miolo">
        <div className="numeros">
          <Numero rotulo="Pagamentos sem nota" valor={resumo.pagamentosSemNota} cor={resumo.pagamentosSemNota ? 'crit' : 'ok'} extra={reais(resumo.valorPagamentosSemNota)} />
          <Numero rotulo="Notas sem pagamento" valor={resumo.notasSemPagamento} cor={resumo.notasSemPagamento ? 'aten' : 'ok'} extra={reais(resumo.valorNotasSemPagamento)} />
          <Numero rotulo="Conciliado no mês" valor={reais(resumo.conciliadoNoMes)} cor="ok" dinheiro />
          <div className="numero info" style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
            {podePagamento && <button type="button" className="btn principal cheio" onClick={() => goto('novo-pagamento')}><Icon nome="mais1" /> Pagamento</button>}
            {podeNota && <button type="button" className="btn cheio" onClick={() => goto('nova-nota')}><Icon nome="mais1" /> Nota</button>}
          </div>
        </div>

        {tudoEmDia ? (
          <Vazio icone="concilia" titulo="Tudo conciliado" texto="Nenhum pagamento sem nota e nenhuma nota sem pagamento nesta obra." />
        ) : (
          <>
            <div className="abas-claras" role="tablist">
              <button type="button" role="tab" aria-selected={aba === 'pag'} onClick={() => setAba('pag')}>Pagamentos ({pagamentos.length})</button>
              <button type="button" role="tab" aria-selected={aba === 'nota'} onClick={() => setAba('nota')}>Notas ({notas.length})</button>
            </div>
            <div className="colunas">
              <div className={`coluna ${aba !== 'pag' ? 'escondida' : ''}`}>
                <Bloco titulo="Pagamentos pendentes" direita={<span className="rotulo">mais antigos primeiro</span>}>
                  {pagamentos.length === 0 && <div className="bloco-corpo">Nenhum pagamento pendente.</div>}
                  {pagamentos.map((p) => (
                    <button key={p.id} type="button" className="cartao-conc" aria-pressed={p.id === pagId} onClick={() => escolherPagamento(p)}>
                      <span className="marca-sel" />
                      <span className="corpo">
                        <span className="titulo">{p.fornecedor_nome}</span>
                        <span className="meta"><span>{dataBR(p.data_pagamento)}</span><span>{p.forma}</span><span>{p.categoria}</span></span>
                        <span className="etiquetas">
                          <Etiqueta lista="pagamento" valor={p.situacao} />
                          <Etiqueta cor="neutra">há {diasSemNota(p, hoje)} dias</Etiqueta>
                        </span>
                      </span>
                      <span className="valor-grande">{reais(p.valor)}{p.falta !== p.valor && <small>falta {reais(p.falta)}</small>}</span>
                    </button>
                  ))}
                </Bloco>
              </div>
              <div className={`coluna ${aba !== 'nota' ? 'escondida' : ''}`}>
                <Bloco titulo="Notas pendentes" direita={pag ? <Etiqueta cor="aten">Sugestões de {pag.fornecedor_nome}</Etiqueta> : <span className="rotulo">mais antigas primeiro</span>}>
                  {notasOrdenadas.length === 0 && <div className="bloco-corpo">Nenhuma nota pendente.</div>}
                  {notasOrdenadas.map((n) => (
                    <button key={n.id} type="button" className={`cartao-conc ${n.sugestao ? 'sugerida' : ''}`} aria-pressed={n.id === notaId} onClick={() => escolherNota(n)}>
                      <span className="marca-sel" />
                      <span className="corpo">
                        <span className="titulo">Nota {n.numero} · {n.fornecedor_nome}</span>
                        <span className="meta"><span>emitida {dataBR(n.data_emissao)}</span>{n.recebida_por && <span>{n.recebida_por}</span>}</span>
                        <span className="etiquetas">
                          <Etiqueta lista="nota" valor={n.situacao} />
                          {n.sugestao && <Etiqueta cor="aten">Sugestão</Etiqueta>}
                        </span>
                      </span>
                      <span className="valor-grande">{reais(n.valor)}{n.falta !== n.valor && <small>falta {reais(n.falta)}</small>}</span>
                    </button>
                  ))}
                </Bloco>
              </div>
            </div>
          </>
        )}

        {pag && (
          <div className="barra-vincular" role="region" aria-label="Vincular">
            {dispensando ? (
              <>
                <p>Por que este pagamento não terá nota?</p>
                <input className="campo-claro" style={{ flex: "1 1 220px" }} value={motivo}
                  onChange={(e) => setMotivo(e.target.value)} placeholder="ex.: diária paga com recibo" aria-label="Motivo da dispensa" />
                <button type="button" className="btn principal" onClick={confirmarDispensa}>Dispensar nota</button>
                <button type="button" className="btn fantasma" onClick={() => setDispensando(false)}>Cancelar</button>
              </>
            ) : nota ? (
              <>
                <p>Vincular <b>{pag.fornecedor_nome}</b> ({reais(pag.falta)}) à nota <b>{nota.numero}</b> ({reais(nota.falta)}). Valor:</p>
                <input className="campo-claro" style={{ width: 140 }} inputMode="decimal"
                  value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Valor do vínculo" />
                <button type="button" className="btn principal" onClick={confirmarVinculo}>Vincular</button>
                <button type="button" className="btn fantasma" onClick={limpar}>Cancelar</button>
              </>
            ) : (
              <>
                <p>Pagamento de <b>{pag.fornecedor_nome}</b> escolhido. Agora escolha a nota.</p>
                {podeDispensar && <button type="button" className="btn fantasma" onClick={() => setDispensando(true)}>Dispensa nota</button>}
                <button type="button" className="btn fantasma" onClick={limpar}>Cancelar</button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}
