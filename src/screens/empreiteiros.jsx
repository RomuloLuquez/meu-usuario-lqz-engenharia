// Empreiteiros: o fluxo dos contratos com quem executa (só o Gestor).
// Cada cartão anda pelas colunas por botão (← →), sem arrastar. Ao ir para
// "Aprovado / Ativo" abre o cadastro do valor (Global ou Por escopo).
// Não é a medição do cliente (screens/medicao.jsx): aqui é o que a obra paga.
import { pode } from '../lib/permissoes'
import { useState } from 'react'
import {
  listarContratosEmpreiteiro, criarContratoEmpreiteiro, moverContratoEmpreiteiro, listarNomesDosFornecedores,
  buscarFichaEmpreiteiro, criarBoletimEmpreiteiro,
} from '../lib/dados'
import { SITUACOES_CONTRATO_EMPREITEIRO, TIPOS_VALOR_CONTRATO, UNIDADES_ITEM_CONTRATO } from '../lib/situacoes'
import {
  proximaSituacao, situacaoAnterior, pedeValorAoMover, errosDoNovoContrato, errosDoValor, valorTemErro,
  totalDoFormulario, lerNumero, valorDaLinha, ATIVO, CONCLUIDO, GLOBAL, POR_ESCOPO,
  proximoNumeroDoBoletim, resumoDoBoletim, errosDoBoletim, boletimTemErro, faltaDoItem, percentualDoItem, somarReais,
} from '../lib/empreiteiros'
import { reais, hojeIso, dataBR } from '../lib/formato'
import { Cabecalho, Numero, Bloco, Etiqueta, Carregando, Vazio, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'
import { Folha } from './materiais'

const TITULO = 'Empreiteiros'
const porcento = (n) => `${Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`

export function Empreiteiros({ avisar, goto, perfil }) {
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    contratos: listarContratosEmpreiteiro(), fornecedores: listarNomesDosFornecedores(),
  }))
  if (carregando) return <><Cabecalho titulo={TITULO} /><Carregando /></>
  if (erro) {
    return (
      <>
        <Cabecalho titulo={TITULO} />
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não foi possível carregar os contratos. {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }
  return <Quadro inicial={data} avisar={avisar} goto={goto} perfil={perfil} />
}

function Quadro({ inicial, avisar, goto, perfil }) {
  const podeMover = pode('empreiteiros.editar', perfil)
  const [contratos, setContratos] = useState(inicial.contratos)
  // { tipo: 'novo' } | { tipo: 'valor', contrato }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)
  const trocar = (id, novo) => setContratos((cs) => cs.map((c) => (c.id === id ? novo : c)))

  async function criar(dados) {
    const { data: salvo, erro } = await criarContratoEmpreiteiro(dados)
    if (erro) { avisar(`Contrato não salvo: ${erro}`); return false }
    setContratos((cs) => [...cs, salvo])
    fechar()
    avisar('Contrato criado em "Em Elaboração"')
    return true
  }

  // Quem decide se pode mover é a camada de dados; a tela só mostra o motivo.
  async function mover(contrato, para, valor) {
    trocar(contrato.id, { ...contrato, salvando: true })
    const { data: salvo, erro } = await moverContratoEmpreiteiro(contrato.id, para, valor)
    if (erro) { trocar(contrato.id, contrato); avisar(`Não foi possível mover: ${erro}`); return false }
    trocar(contrato.id, salvo)
    fechar()
    avisar(`Movido para "${para}"`)
    return true
  }

  const pedirMover = (contrato, para) => (
    pedeValorAoMover(contrato, para) ? setFolha({ tipo: 'valor', contrato }) : mover(contrato, para))

  const ativos = contratos.filter((c) => c.situacao === ATIVO)

  return (
    <>
      <Cabecalho titulo={TITULO} sub="Contratos e medições desta obra"
        acao={pode('empreiteiros.criar', perfil) && <button type="button" className="acao-topo" onClick={() => setFolha({ tipo: 'novo' })}><Icon nome="mais1" />Novo contrato</button>} />
      <div className="miolo">
        {contratos.length === 0 ? (
          <Vazio icone="fornecedor" titulo="Nenhum contrato de empreiteiro nesta obra"
            texto="Cada contrato é um serviço entregue a um empreiteiro (ex.: forro de gesso). Ele nasce em elaboração e é medido quando ativo.">
            <button type="button" className="btn principal" onClick={() => setFolha({ tipo: 'novo' })}>Criar o primeiro contrato</button>
          </Vazio>
        ) : (
          <>
            <div className="numeros">
              <Numero rotulo="Contratos ativos" valor={ativos.length} />
              <Numero rotulo="Contratado (ativos)" valor={reais(somarReais(ativos, 'total'))} dinheiro />
              <Numero rotulo="Medido (ativos)" valor={reais(somarReais(ativos, 'medido'))} dinheiro />
              <Numero rotulo="Saldo a medir" valor={reais(somarReais(ativos, 'saldo'))} dinheiro />
            </div>
            <div className="quadro" role="list" aria-label="Fluxo dos contratos">
              {SITUACOES_CONTRATO_EMPREITEIRO.map((coluna) => {
                const doCol = contratos.filter((c) => c.situacao === coluna)
                return (
                  <section key={coluna} className="quadro-coluna" role="listitem" aria-label={coluna}>
                    <header><span>{coluna}</span><span className="conta">{doCol.length}</span></header>
                    {doCol.length === 0 && <p className="nenhum">Nenhum contrato.</p>}
                    {doCol.map((c) => <CartaoContrato key={c.id} c={c} onMover={podeMover ? pedirMover : null} onAbrir={() => goto('empreiteiro', { id: c.id })} />)}
                  </section>
                )
              })}
            </div>
            <p className="nota-rodape">No celular, deslize o quadro para o lado para ver as outras colunas.</p>
          </>
        )}
      </div>

      {folha?.tipo === 'novo' && <NovoContrato fornecedores={inicial.fornecedores} onCriar={criar} onFechar={fechar} />}
      {folha?.tipo === 'valor' && (
        <FolhaValor contrato={folha.contrato} onFechar={fechar}
          onConfirmar={(valor) => mover(folha.contrato, ATIVO, valor)} />
      )}
    </>
  )
}

function CartaoContrato({ c, onMover, onAbrir }) {
  const anterior = situacaoAnterior(c.situacao)
  const proxima = proximaSituacao(c.situacao)
  const mostraMedido = c.situacao === ATIVO || c.situacao === CONCLUIDO
  return (
    <article className="pedido contrato-emp">
      <div className="titulo">{c.fornecedor_nome}</div>
      <div className="meta"><span>{c.descricao}</span></div>
      {c.total > 0
        ? <div className="qtd">{reais(c.total)}</div>
        : <div className="meta"><span>Valor a definir ao ativar</span></div>}
      {c.tipo_valor && <div className="meta"><span>{c.tipo_valor === GLOBAL ? 'Valor global' : `Por escopo · ${c.itens.length} ite${c.itens.length === 1 ? 'm' : 'ns'}`}</span></div>}
      {mostraMedido && (
        <div className="medido">
          <div className="barra-avanco" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.percentual}
            aria-label={`${porcento(c.percentual)} medido`}>
            <i style={{ width: `${c.percentual}%` }} />
          </div>
          <div className="meta"><span><b>{porcento(c.percentual)}</b> medido · {reais(c.medido)}</span><span>saldo {reais(c.saldo)}</span></div>
          <button type="button" className="btn pequeno cheio" disabled={c.salvando} onClick={onAbrir}>
            {c.situacao === ATIVO ? 'Ficha de medição' : 'Ver medições'}
          </button>
        </div>
      )}
      {onMover && <div className="mover">
        {anterior && (
          <button type="button" className="btn pequeno" disabled={c.salvando} onClick={() => onMover(c, anterior)}
            aria-label={`Voltar para ${anterior}`} title={`Voltar para ${anterior}`}>←</button>
        )}
        {proxima && (
          <button type="button" className="btn pequeno principal" disabled={c.salvando} onClick={() => onMover(c, proxima)}>
            {c.salvando ? 'Salvando…' : `${proxima} →`}
          </button>
        )}
      </div>}
    </article>
  )
}

function NovoContrato({ fornecedores, onCriar, onFechar }) {
  const [dados, setDados] = useState({ fornecedor_id: '', descricao: '' })
  const [tocados, setTocados] = useState({})
  const [enviando, setEnviando] = useState(false)
  const erros = errosDoNovoContrato(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    setTocados({ fornecedor_id: true, descricao: true })
    if (Object.keys(erros).length) return
    setEnviando(true)
    if (!(await onCriar(dados))) setEnviando(false)
  }

  return (
    <Folha titulo="Novo contrato" onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label className="rotulo" htmlFor="ce-fornecedor">Empreiteiro</label>
          <select id="ce-fornecedor" className="campo-claro" value={dados.fornecedor_id} autoFocus
            aria-invalid={Boolean(mostrar('fornecedor_id'))} onChange={(e) => { mudar('fornecedor_id', e.target.value); tocar('fornecedor_id') }}
            onBlur={() => tocar('fornecedor_id')}>
            <option value="">Escolha do cadastro de fornecedores</option>
            {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
          {mostrar('fornecedor_id') && <span className="erro-campo">{erros.fornecedor_id}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="ce-descricao">Serviço contratado</label>
          <input id="ce-descricao" className="campo-claro" placeholder="ex.: Forro de gesso da sala" value={dados.descricao}
            aria-invalid={Boolean(mostrar('descricao'))} onChange={(e) => mudar('descricao', e.target.value)} onBlur={() => tocar('descricao')} />
          {mostrar('descricao') && <span className="erro-campo">{erros.descricao}</span>}
        </div>
        <p className="nota-rodape">O contrato nasce em “Em Elaboração”. O valor é cadastrado quando ele for para “Aprovado / Ativo”.</p>
        <div className="acoes"><button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : 'Criar contrato'}</button></div>
      </form>
    </Folha>
  )
}

// ── Cadastro do valor (abre ao ativar) ───────────────────────
const linhaVazia = () => ({ chave: Math.random().toString(36).slice(2), descricao: '', unidade: '', quantidade: '', preco_unitario: '' })
const paraTexto = (n) => (n == null ? '' : String(n).replace('.', ','))
const soNumero = (texto) => texto.replace(/[^0-9,.]/g, '')

function FolhaValor({ contrato, onConfirmar, onFechar }) {
  // Se o contrato já teve valor (voltou e está sendo reativado), o formulário nasce com ele.
  const [tipo, setTipo] = useState(contrato.tipo_valor ?? '')
  const [valorGlobal, setValorGlobal] = useState(contrato.tipo_valor === GLOBAL ? paraTexto(contrato.valor_global) : '')
  const [itens, setItens] = useState(() => (contrato.itens?.length
    ? contrato.itens.map((i) => ({ chave: i.id, descricao: i.descricao, unidade: i.unidade, quantidade: paraTexto(i.quantidade), preco_unitario: paraTexto(i.preco_unitario) }))
    : [linhaVazia()]))
  const [tocados, setTocados] = useState({})
  const [tentou, setTentou] = useState(false)
  const [removendo, setRemovendo] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const valor = { tipo_valor: tipo, valor_global: valorGlobal, itens }
  const erros = errosDoValor(valor)
  const tocar = (chave) => setTocados((t) => ({ ...t, [chave]: true }))
  const mostrar = (chave, msg) => (tentou || tocados[chave]) && msg
  const mudarItem = (n, campo, v) => setItens((is) => is.map((i, k) => (k === n ? { ...i, [campo]: v } : i)))
  const vazia = (i) => !i.descricao && !i.unidade && !i.quantidade && !i.preco_unitario
  const total = tipo === GLOBAL ? (lerNumero(valorGlobal) ?? 0) : totalDoFormulario(itens)

  function remover(n) {
    setItens((is) => is.filter((_, k) => k !== n))
    setRemovendo(null)
  }

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    setTentou(true)
    if (valorTemErro(erros)) return
    setEnviando(true)
    if (!(await onConfirmar(valor))) setEnviando(false)
  }

  return (
    <Folha titulo="Valor do contrato" onFechar={onFechar}>
      <p className="folha-resumo">{contrato.fornecedor_nome} · {contrato.descricao}</p>
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <span className="rotulo">Como o valor é contratado</span>
          <div className="botoes-escolha dois-botoes" role="group" aria-label="Como o valor é contratado">
            {TIPOS_VALOR_CONTRATO.map((t) => (
              <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}>{t}</button>
            ))}
          </div>
          {tentou && erros.geral && !tipo && <span className="erro-campo">{erros.geral}</span>}
        </div>

        {tipo === GLOBAL && (
          <div className="campo">
            <label className="rotulo" htmlFor="ce-valor">Valor total (R$)</label>
            <input id="ce-valor" className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="ex.: 30.000,00" autoFocus
              value={valorGlobal} aria-invalid={Boolean(mostrar('global', erros.valor_global))}
              onChange={(e) => setValorGlobal(soNumero(e.target.value))} onBlur={() => tocar('global')} />
            {mostrar('global', erros.valor_global) && <span className="erro-campo">{erros.valor_global}</span>}
          </div>
        )}

        {tipo === POR_ESCOPO && (
          <div className="escopo">
            {itens.map((item, n) => {
              const e = erros.itens?.[n] ?? {}
              const id = (campo) => `ce-${campo}-${item.chave}`
              const q = lerNumero(item.quantidade)
              const p = lerNumero(item.preco_unitario)
              return (
                <fieldset key={item.chave} className="escopo-linha">
                  <legend className="rotulo">Item {n + 1}</legend>
                  <div className="campo descricao">
                    <label className="rotulo" htmlFor={id('desc')}>Descrição</label>
                    <input id={id('desc')} className="campo-claro" placeholder="ex.: Placas de drywall" value={item.descricao}
                      aria-invalid={Boolean(mostrar(`${item.chave}-d`, e.descricao))}
                      onChange={(ev) => mudarItem(n, 'descricao', ev.target.value)} onBlur={() => tocar(`${item.chave}-d`)} />
                    {mostrar(`${item.chave}-d`, e.descricao) && <span className="erro-campo">{e.descricao}</span>}
                  </div>
                  <div className="campo">
                    <label className="rotulo" htmlFor={id('un')}>Unidade</label>
                    <select id={id('un')} className="campo-claro" value={item.unidade}
                      aria-invalid={Boolean(mostrar(`${item.chave}-u`, e.unidade))}
                      onChange={(ev) => { mudarItem(n, 'unidade', ev.target.value); tocar(`${item.chave}-u`) }} onBlur={() => tocar(`${item.chave}-u`)}>
                      <option value="">—</option>
                      {UNIDADES_ITEM_CONTRATO.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                    {mostrar(`${item.chave}-u`, e.unidade) && <span className="erro-campo">{e.unidade}</span>}
                  </div>
                  <div className="campo">
                    <label className="rotulo" htmlFor={id('qtd')}>Quantidade</label>
                    <input id={id('qtd')} className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="ex.: 200"
                      value={item.quantidade} aria-invalid={Boolean(mostrar(`${item.chave}-q`, e.quantidade))}
                      onChange={(ev) => mudarItem(n, 'quantidade', soNumero(ev.target.value))} onBlur={() => tocar(`${item.chave}-q`)} />
                    {mostrar(`${item.chave}-q`, e.quantidade) && <span className="erro-campo">{e.quantidade}</span>}
                  </div>
                  <div className="campo">
                    <label className="rotulo" htmlFor={id('preco')}>R$ unitário</label>
                    <input id={id('preco')} className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="ex.: 80,00"
                      value={item.preco_unitario} aria-invalid={Boolean(mostrar(`${item.chave}-p`, e.preco_unitario))}
                      onChange={(ev) => mudarItem(n, 'preco_unitario', soNumero(ev.target.value))} onBlur={() => tocar(`${item.chave}-p`)} />
                    {mostrar(`${item.chave}-p`, e.preco_unitario) && <span className="erro-campo">{e.preco_unitario}</span>}
                  </div>
                  <div className="escopo-pe">
                    <span>Valor do item: <b>{q && p ? reais(valorDaLinha(q, p)) : '—'}</b></span>
                    {itens.length > 1 && removendo !== n && (
                      <button type="button" className="btn pequeno"
                        onClick={() => (vazia(item) ? remover(n) : setRemovendo(n))}>Remover</button>
                    )}
                  </div>
                  {removendo === n && (
                    <div className="faixa crit" role="alert">
                      <span>Remover o item {n + 1}{item.descricao ? ` (${item.descricao})` : ''}? O que foi digitado nele se perde.</span>
                      <button type="button" className="btn pequeno escuro" onClick={() => remover(n)}>Sim, remover</button>
                      <button type="button" className="btn pequeno" onClick={() => setRemovendo(null)}>Cancelar</button>
                    </div>
                  )}
                </fieldset>
              )
            })}
            {tentou && erros.geral && <span className="erro-campo">{erros.geral}</span>}
            <button type="button" className="btn cheio" onClick={() => setItens((is) => [...is, linhaVazia()])}>
              <Icon nome="mais1" />Adicionar item
            </button>
          </div>
        )}

        {tipo && (
          <div className="escopo-total" aria-live="polite">
            <span className="rotulo">Total do contrato</span>
            <b>{reais(total)}</b>
          </div>
        )}
        {tentou && valorTemErro(erros) && tipo && <div className="faixa crit" role="alert">Corrija os campos marcados em vermelho.</div>}
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar valor e ativar'}</button>
        </div>
      </form>
    </Folha>
  )
}

// ── Ficha de medição (abre pelo cartão) ──────────────────────
export function FichaEmpreiteiro({ goto, avisar, perfil, params }) {
  const voltar = () => goto('empreiteiros')
  const { data, erro, carregando, recarregar } = useCarga(() => buscarFichaEmpreiteiro(params?.id))
  if (carregando) return <><Cabecalho titulo="Ficha de medição" onVoltar={voltar} /><Carregando /></>
  if (erro) {
    return (
      <>
        <Cabecalho titulo="Ficha de medição" onVoltar={voltar} />
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não foi possível abrir a ficha. {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }
  return <Ficha inicial={data} avisar={avisar} onVoltar={voltar} perfil={perfil} />
}

function Ficha({ inicial, avisar, onVoltar, perfil }) {
  const [ficha, setFicha] = useState(inicial)
  const [nova, setNova] = useState(false)
  const { contrato: c, itens, boletins } = ficha
  const ativo = c.situacao === ATIVO

  async function salvar(entrada) {
    const { data: atualizada, erro } = await criarBoletimEmpreiteiro(c.id, entrada)
    if (erro) { avisar(`Medição não salva: ${erro}`); return false }
    setFicha(atualizada)
    setNova(false)
    avisar(`Boletim nº ${atualizada.boletins[0].numero} salvo`)
    return true
  }

  return (
    <>
      <Cabecalho titulo={c.fornecedor_nome} sub={c.descricao} onVoltar={onVoltar}
        acao={ativo && pode('empreiteiros.lancar_boletim', perfil) && <button type="button" className="acao-topo" onClick={() => setNova(true)}><Icon nome="mais1" />Nova medição</button>} />
      <div className="miolo">
        <div className="etiquetas">
          <Etiqueta lista="contrato_empreiteiro" valor={c.situacao} />
          <Etiqueta cor="neutra">{c.tipo_valor === GLOBAL ? 'Valor global' : 'Por escopo'}</Etiqueta>
        </div>
        {!ativo && <div className="faixa info">Só contrato “Aprovado / Ativo” recebe medição. Este está em “{c.situacao}”.</div>}
        <div className="numeros">
          <Numero rotulo="Valor do contrato" valor={reais(c.total)} dinheiro />
          <Numero rotulo="Medido acumulado" valor={reais(c.medido)} extra={`${porcento(c.percentual)} do contrato`} dinheiro />
          <Numero rotulo="Saldo a medir" valor={reais(c.saldo)} cor={c.saldo > 0 ? '' : 'ok'} dinheiro />
          <Numero rotulo="Boletins" valor={boletins.length} />
        </div>
        <div className="barra-avanco grande" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.percentual} aria-label={`${porcento(c.percentual)} medido`}>
          <i style={{ width: `${c.percentual}%` }} />
        </div>

        {c.tipo_valor === POR_ESCOPO && (
          <Bloco titulo="Itens do contrato">
            <div className="tabela-rola">
              <table className="tabela tabela-cartoes">
                <thead>
                  <tr><th>Item</th><th className="num">Contratado</th><th className="num">Preço</th><th className="num">Medido</th><th className="num">%</th><th className="num">Falta</th></tr>
                </thead>
                <tbody>
                  {itens.map((i) => {
                    const pct = percentualDoItem(i)
                    return (
                      <tr key={i.id}>
                        <td data-rotulo="Item"><b>{i.descricao}</b></td>
                        <td className="num" data-rotulo="Contratado">{qtd(i.quantidade)} {i.unidade}</td>
                        <td className="num" data-rotulo="Preço">{reais(i.preco_unitario)}/{i.unidade}</td>
                        <td className="num" data-rotulo="Medido">{qtd(i.qtd_medida)} {i.unidade}</td>
                        <td className="num" data-rotulo="%">{porcento(pct)}</td>
                        <td className="num" data-rotulo="Falta">{qtd(faltaDoItem(i))} {i.unidade}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Bloco>
        )}

        <Bloco titulo="Histórico de medições" direita={boletins.length ? `${boletins.length} ${boletins.length > 1 ? 'boletins' : 'boletim'}` : null}>
          {boletins.length === 0 ? (
            <div className="bloco-corpo">
              {ativo ? 'Nenhuma medição ainda. Toque em “Nova medição” para lançar o boletim nº 1.' : 'Nenhuma medição lançada.'}
            </div>
          ) : boletins.map((b) => (
            <div key={b.id} className="linha-item">
              <div className="corpo">
                <div className="titulo">Boletim nº {b.numero}</div>
                <div className="meta"><span>{dataBR(b.data)}</span><span>{porcento(c.total > 0 ? (b.valor / c.total) * 100 : 0)} do contrato</span></div>
              </div>
              <div className="num-dir">{reais(b.valor)}</div>
            </div>
          ))}
        </Bloco>
      </div>

      {nova && <NovaMedicao ficha={ficha} onSalvar={salvar} onFechar={() => setNova(false)} />}
    </>
  )
}

const qtd = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 4 })
const dec2 = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// O campo em que a pessoa digitou mostra o que ela digitou; os outros, o calculado.
function valorDoCampo(campo, nome, calculado, formatar) {
  if (campo?.fonte === nome) return campo.texto
  if (!calculado || !campo?.texto) return ''
  return formatar(calculado[nome])
}

function NovaMedicao({ ficha, onSalvar, onFechar }) {
  const { contrato: c, itens, boletins } = ficha
  const hoje = hojeIso()
  const [data, setData] = useState(hoje)
  const [global, setGlobal] = useState({ fonte: 'percentual', texto: '' })
  const [linhas, setLinhas] = useState({})
  const [tentou, setTentou] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const entrada = { data, global, linhas }
  const erros = errosDoBoletim(c, itens, entrada, hoje)
  const resumo = resumoDoBoletim(c, itens, entrada)
  const numero = proximoNumeroDoBoletim(boletins)
  const digitar = (itemId, fonte, texto) => setLinhas((ls) => ({ ...ls, [itemId]: { fonte, texto: soNumero(texto) } }))
  // Passar de 100% aparece na hora; campo vazio só depois de tentar salvar.
  const erroDoItem = (id) => erros.itens?.[id]

  async function enviar(e) {
    e.preventDefault()
    if (enviando) return
    setTentou(true)
    if (boletimTemErro(erros)) return
    setEnviando(true)
    if (!(await onSalvar(entrada))) setEnviando(false)
  }

  return (
    <Folha titulo={`Nova medição · boletim nº ${numero}`} onFechar={onFechar}>
      <p className="folha-resumo">{c.fornecedor_nome} · {c.descricao} · já medido {reais(c.medido)} ({porcento(c.percentual)})</p>
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label className="rotulo" htmlFor="bol-data">Data da medição</label>
          <input id="bol-data" type="date" className="campo-claro" value={data} max={hoje}
            aria-invalid={Boolean(erros.data)} onChange={(e) => setData(e.target.value)} />
          {erros.data && <span className="erro-campo">{erros.data}</span>}
        </div>

        {c.tipo_valor === GLOBAL ? (
          <fieldset className="medir-linha">
            <legend className="rotulo">Quanto foi executado</legend>
            <div className="medir-campos dois">
              <div className="campo">
                <label className="rotulo" htmlFor="bol-pct">% do contrato</label>
                <input id="bol-pct" className="campo-claro" inputMode="decimal" autoComplete="off" autoFocus placeholder="ex.: 20"
                  value={valorDoCampo(global, 'percentual', resumo.global, dec2)} aria-invalid={Boolean(erros.global && (tentou || global.texto))}
                  onChange={(e) => setGlobal({ fonte: 'percentual', texto: soNumero(e.target.value) })} />
              </div>
              <div className="campo">
                <label className="rotulo" htmlFor="bol-valor">Valor (R$)</label>
                <input id="bol-valor" className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="ex.: 6.000,00"
                  value={valorDoCampo(global, 'valor', resumo.global, dec2)} aria-invalid={Boolean(erros.global && (tentou || global.texto))}
                  onChange={(e) => setGlobal({ fonte: 'valor', texto: soNumero(e.target.value) })} />
              </div>
            </div>
            <p className="nota-rodape">Digite o % ou o valor: o outro é calculado. Saldo do contrato: {reais(c.saldo)}.</p>
            {erros.global && (tentou || global.texto) && <span className="erro-campo">{erros.global}</span>}
          </fieldset>
        ) : (
          itens.map((i) => {
            const campo = linhas[i.id]
            const calc = resumo.linhas?.[i.id]
            const falta = faltaDoItem(i)
            const erro = erroDoItem(i.id)
            const id = (n) => `bol-${n}-${i.id}`
            return (
              <fieldset key={i.id} className="medir-linha">
                <legend className="rotulo">{i.descricao}</legend>
                <p className="nota-rodape">
                  Contratado {qtd(i.quantidade)} {i.unidade} a {reais(i.preco_unitario)} · já medido {qtd(i.qtd_medida)} {i.unidade} · falta {qtd(falta)} {i.unidade}
                </p>
                {falta <= 0 ? <p className="nota-rodape"><b>Item medido por inteiro.</b></p> : (
                  <div className="medir-campos">
                    <div className="campo">
                      <label className="rotulo" htmlFor={id('q')}>Quantidade ({i.unidade})</label>
                      <input id={id('q')} className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="0"
                        value={valorDoCampo(campo, 'quantidade', calc, qtd)} aria-invalid={Boolean(erro)}
                        onChange={(e) => digitar(i.id, 'quantidade', e.target.value)} />
                    </div>
                    <div className="campo">
                      <label className="rotulo" htmlFor={id('p')}>% do item</label>
                      <input id={id('p')} className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="0"
                        value={valorDoCampo(campo, 'percentual', calc, dec2)} aria-invalid={Boolean(erro)}
                        onChange={(e) => digitar(i.id, 'percentual', e.target.value)} />
                    </div>
                    <div className="campo">
                      <label className="rotulo" htmlFor={id('v')}>Valor (R$)</label>
                      <input id={id('v')} className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="0,00"
                        value={valorDoCampo(campo, 'valor', calc, dec2)} aria-invalid={Boolean(erro)}
                        onChange={(e) => digitar(i.id, 'valor', e.target.value)} />
                    </div>
                  </div>
                )}
                {erro && <span className="erro-campo">{erro}</span>}
              </fieldset>
            )
          })
        )}
        {c.tipo_valor === POR_ESCOPO && <p className="nota-rodape">Em cada item, digite a quantidade, o % ou o valor: a quantidade é a que vale, e os outros saem dela.</p>}

        <div className="escopo-total boletim-total" aria-live="polite">
          <div><span className="rotulo">Total do boletim</span><b>{reais(resumo.valor)}</b></div>
          <div><span className="rotulo">Novo acumulado</span><b>{reais(resumo.novoMedido)}</b><small>{porcento(resumo.novoPercentual)} · saldo {reais(resumo.novoSaldo)}</small></div>
        </div>
        {tentou && erros.geral && <div className="faixa crit" role="alert">{erros.geral}</div>}
        {tentou && !erros.geral && boletimTemErro(erros) && <div className="faixa crit" role="alert">Corrija o que está marcado em vermelho.</div>}
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>{enviando ? 'Salvando…' : `Salvar boletim nº ${numero}`}</button>
        </div>
      </form>
    </Folha>
  )
}
