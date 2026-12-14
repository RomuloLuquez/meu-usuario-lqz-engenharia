// Materiais: quadro de pedidos e estoque da obra escolhida (só o Gestor).
// Cada cartão é um pedido que anda pelas colunas por botão, sem arrastar.
// A tela muda na hora (otimista) e desfaz se a camada de dados recusar.
import { useEffect, useRef, useState } from 'react'
import {
  listarPedidos, criarPedido, moverPedido, listarCatalogoDeMateriais, listarFornecedoresDoPedido,
  listarInsumos, listarMovimentos, darBaixa,
} from '../lib/dados'
import {
  contarCriticos, filtrarInsumos, errosDaBaixa, insumoCritico, saldoDepoisDaBaixa, insumosComSaldo,
} from '../lib/estoque'
import { SITUACOES_PEDIDO, PRIORIDADES_PEDIDO } from '../lib/situacoes'
import {
  proximaSituacao, diasNaColuna, prazoAteAlmoxarifado, pedidoAtrasado, recebimentoComProblema,
  contadoresDosPedidos, errosDoNovoPedido, motivoParaNaoMover, quantidadeComUnidade, lerQuantidade,
  pedeDadosAoMover, entrouEm, SITUACAO_FINAL,
} from '../lib/materiais'
import { hojeIso, dataBR, dataCurta } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Numero, Carregando, Vazio, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'

const ENTREGUE = SITUACAO_FINAL
let provisorios = 0 // id do cartão que aparece antes da camada de dados responder

export function Materiais({ avisar }) {
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    pedidos: listarPedidos(), catalogo: listarCatalogoDeMateriais(), fornecedores: listarFornecedoresDoPedido(),
    insumos: listarInsumos(),
  }))
  if (carregando) return <><Cabecalho titulo="Materiais" /><Carregando /></>
  if (erro) {
    return (
      <>
        <Cabecalho titulo="Materiais" />
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não foi possível carregar os pedidos. {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }
  return <Quadro inicial={data} avisar={avisar} />
}

function Quadro({ inicial, avisar }) {
  const hoje = hojeIso()
  const [pedidos, setPedidos] = useState(inicial.pedidos)
  const [insumos, setInsumos] = useState(inicial.insumos)
  const [aba, setAba] = useState('Quadro')
  // { tipo: 'novo' } | { tipo: 'mover', pedido, para } | { tipo: 'baixa' } | { tipo: 'historico', insumo }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)

  // Entrada e saída automáticas mudam o saldo: busca o estoque de novo.
  // Devolve se conseguiu, para a tela não dizer "lançado no estoque" sem ter o saldo novo.
  async function atualizarEstoque() {
    const { data, erro } = await listarInsumos()
    if (erro) return false
    setInsumos(data)
    return true
  }

  async function baixar(dados) {
    // Guarda só a linha mexida: desfazer a lista toda apagaria o que outra ação mudou nesse meio-tempo.
    const linhaAntes = insumos.find((i) => i.id === dados.insumo_id)
    const q = lerQuantidade(dados.quantidade)
    setInsumos((is) => is.map((i) => {
      if (i.id !== dados.insumo_id) return i
      const saldo = saldoDepoisDaBaixa(i.saldo, q)
      return { ...i, saldo, critico: insumoCritico(saldo, i.saldo_minimo), salvando: true }
    }))
    fechar()
    const { data: salvo, erro } = await darBaixa(dados)
    if (erro) {
      setInsumos((is) => is.map((i) => (i.id === dados.insumo_id ? linhaAntes : i)))
      avisar(`Baixa não feita: ${erro}`)
      return
    }
    setInsumos((is) => is.map((i) => (i.id === salvo.id ? salvo : i)))
    avisar('Baixa de estoque registrada')
  }

  const trocar = (id, novo) => setPedidos((ps) => ps.map((p) => (p.id === id ? novo : p)))

  async function criar(dados) {
    const m = inicial.catalogo.find((x) => x.id === dados.material_id)
    const provisorio = {
      id: `provisorio-${++provisorios}`, material_id: m.id, material_nome: m.nome, unidade: m.unidade, categoria: m.categoria,
      quantidade: lerQuantidade(dados.quantidade), frente: dados.frente.trim(), prioridade: dados.prioridade,
      situacao: 'Solicitar', fornecedor_id: null, fornecedor_nome: null, previsao_entrega: null,
      qtd_bate_nf: null, estado_ok: null, avarias: null, historico: [{ situacao: 'Solicitar', data: hoje }],
      salvando: true,
    }
    setPedidos((ps) => [...ps, provisorio])
    fechar()
    setAba('Quadro')
    const { data: salvo, erro } = await criarPedido(dados)
    if (erro) { setPedidos((ps) => ps.filter((p) => p.id !== provisorio.id)); avisar(`Pedido não salvo: ${erro}`); return }
    trocar(provisorio.id, salvo)
    avisar('Pedido criado em "Solicitar"')
  }

  async function mover(pedido, para, dados = {}) {
    const fornecedor = inicial.fornecedores.find((f) => f.id === dados.fornecedor_id)
    const previsto = {
      ...pedido, ...dados, situacao: para,
      ...(fornecedor ? { fornecedor_nome: fornecedor.nome } : {}),
      ...(para === 'No almoxarifado'
        ? { qtd_recebida: lerQuantidade(dados.qtd_recebida), observacao_recebimento: dados.observacao?.trim() || null }
        : {}),
      historico: [...pedido.historico, { situacao: para, data: hoje }],
      salvando: true,
    }
    trocar(pedido.id, previsto)
    fechar()
    const { data: salvo, erro } = await moverPedido(pedido.id, para, dados)
    if (erro) { trocar(pedido.id, pedido); avisar(`Não foi possível mover: ${erro}`); return }
    trocar(pedido.id, salvo)
    if (para === 'No almoxarifado' || para === ENTREGUE) {
      if (await atualizarEstoque()) {
        avisar(para === ENTREGUE ? `Movido para "${para}" e baixado do estoque` : `Movido para "${para}" e lançado no estoque`)
      } else avisar(`Movido para "${para}", mas o estoque não atualizou na tela. Abra Materiais de novo para ver o saldo.`)
    } else avisar(`Movido para "${para}"`)
  }

  // Coluna que pede algo abre a folha com o que falta; as outras vão com um clique.
  const pedirMover = (pedido, para) => (pedeDadosAoMover(para) ? setFolha({ tipo: 'mover', pedido, para }) : mover(pedido, para))

  const ativos = pedidos.filter((p) => p.situacao !== ENTREGUE)
  const entregues = pedidos.filter((p) => p.situacao === ENTREGUE)
  const conta = contadoresDosPedidos(pedidos, hoje)
  const criticos = contarCriticos(insumos)

  return (
    <>
      <Cabecalho titulo="Materiais" sub="Pedidos e estoque desta obra"
        acao={(
          <div className="acoes-topo">
            <button type="button" className="acao-topo secundaria" onClick={() => setFolha({ tipo: 'baixa' })}>Baixa de estoque</button>
            <button type="button" className="acao-topo" onClick={() => setFolha({ tipo: 'novo' })}><Icon nome="mais1" />Novo pedido</button>
          </div>
        )}>
        <Abas abas={['Quadro', 'Entregues', 'Estoque']} atual={aba} onTrocar={setAba} rotulo="Ver" />
      </Cabecalho>
      <div className="miolo">
        {aba === 'Estoque' ? (
          <Estoque insumos={insumos} onAbrir={(insumo) => setFolha({ tipo: 'historico', insumo })} />
        ) : pedidos.length === 0 ? (
          <Vazio icone="material" titulo="Nenhum pedido de material nesta obra"
            texto="Cada pedido é um lote (ex.: 50 sacos de cimento) que anda da solicitação até a frente de serviço.">
            <button type="button" className="btn principal" onClick={() => setFolha({ tipo: 'novo' })}>Fazer o primeiro pedido</button>
          </Vazio>
        ) : aba === 'Quadro' ? (
          <>
            <div className="numeros">
              <Numero rotulo="Em cotação" valor={conta.emCotacao} />
              <Numero rotulo="Chegando esta semana" valor={conta.chegandoEstaSemana} />
              <Numero rotulo="Atrasados" valor={conta.atrasados} cor={conta.atrasados ? 'crit' : 'ok'}
                extra={conta.atrasados ? 'previsão vencida' : 'nenhum'} />
              <Numero rotulo="Insumos críticos" valor={criticos} cor={criticos ? 'crit' : 'ok'}
                extra={criticos ? 'no mínimo ou abaixo' : 'nenhum'} onClick={() => setAba('Estoque')} />
            </div>
            <div className="quadro" role="list" aria-label="Quadro de pedidos">
              {SITUACOES_PEDIDO.map((coluna) => {
                const doCol = ativos.filter((p) => p.situacao === coluna)
                if (coluna === ENTREGUE) {
                  return (
                    <section key={coluna} className="quadro-coluna" role="listitem" aria-label={coluna}>
                      <header><span>{coluna}</span><span className="conta">{entregues.length}</span></header>
                      <p className="nenhum">Os pedidos entregues saem do quadro.</p>
                      {entregues.length > 0 && <button type="button" className="btn pequeno cheio" onClick={() => setAba('Entregues')}>Ver entregues</button>}
                    </section>
                  )
                }
                return (
                  <section key={coluna} className="quadro-coluna" role="listitem" aria-label={coluna}>
                    <header><span>{coluna}</span><span className="conta">{doCol.length}</span></header>
                    {doCol.length === 0 && <p className="nenhum">Nenhum pedido.</p>}
                    {doCol.map((p) => <CartaoPedido key={p.id} p={p} hoje={hoje} onMover={pedirMover} />)}
                  </section>
                )
              })}
            </div>
            <p className="nota-rodape">No celular, deslize o quadro para o lado para ver as outras colunas.</p>
          </>
        ) : (
          <Entregues pedidos={entregues} />
        )}
      </div>

      {folha?.tipo === 'novo' && <NovoPedido catalogo={inicial.catalogo} onCriar={criar} onFechar={fechar} />}
      {folha?.tipo === 'mover' && (
        <FolhaMover pedido={folha.pedido} para={folha.para} fornecedores={inicial.fornecedores} hoje={hoje}
          onConfirmar={(dados) => mover(folha.pedido, folha.para, dados)} onFechar={fechar} />
      )}
      {folha?.tipo === 'baixa' && <BaixaDeEstoque insumos={insumos} hoje={hoje} onBaixar={baixar} onFechar={fechar} />}
      {folha?.tipo === 'historico' && <Historico insumo={folha.insumo} onFechar={fechar} />}
    </>
  )
}

function CartaoPedido({ p, hoje, onMover }) {
  const atrasado = pedidoAtrasado(p, hoje)
  const problema = recebimentoComProblema(p)
  const dias = diasNaColuna(p, p.historico, hoje)
  const prazo = prazoAteAlmoxarifado(p.historico)
  const proxima = proximaSituacao(p.situacao)
  return (
    <article className={`pedido ${atrasado ? 'atrasado' : problema ? 'alerta' : ''}`}>
      <div className="titulo">{p.material_nome}</div>
      <div className="qtd">{quantidadeComUnidade(p.quantidade, p.unidade)}</div>
      <div className="meta"><span>{p.frente}</span></div>
      <div className="etiquetas">
        {atrasado && <Etiqueta cor="crit">Atrasado</Etiqueta>}
        {p.prioridade === 'Crítico' && <Etiqueta cor="crit">Crítico</Etiqueta>}
        {problema && <Etiqueta cor="aten">Recebido com problema</Etiqueta>}
        {p.categoria && <Etiqueta lista="categoria_material" valor={p.categoria} />}
      </div>
      {(p.fornecedor_nome || (p.situacao === 'Comprado' && p.previsao_entrega)) && (
        <div className="meta">
          {p.fornecedor_nome && <span>{p.fornecedor_nome}</span>}
          {p.situacao === 'Comprado' && p.previsao_entrega && <span>previsão {dataCurta(p.previsao_entrega)}</span>}
        </div>
      )}
      {problema && p.avarias && <div className="avarias">{p.avarias}</div>}
      {p.qtd_recebida != null && p.qtd_recebida !== p.quantidade && (
        <div className="avarias">chegaram {quantidadeComUnidade(p.qtd_recebida, p.unidade)} de {quantidadeComUnidade(p.quantidade, p.unidade)}</div>
      )}
      {p.observacao_recebimento && <div className="meta"><span>Obs.: {p.observacao_recebimento}</span></div>}
      <div className="meta">
        {dias !== null && <span>{dias === 0 ? 'entrou hoje nesta coluna' : `há ${dias} dia${dias > 1 ? 's' : ''} nesta coluna`}</span>}
        {prazo !== null && <span>do pedido ao almoxarifado: {prazo} dia{prazo === 1 ? '' : 's'}</span>}
      </div>
      {/* Enquanto a camada de dados não responde, o cartão ainda não existe lá: não dá para mover. */}
      {proxima && (
        <button type="button" className="btn pequeno cheio" disabled={p.salvando} onClick={() => onMover(p, proxima)}>
          {p.salvando ? 'Salvando…' : `Mover para ${proxima}`}
        </button>
      )}
    </article>
  )
}

function Entregues({ pedidos }) {
  if (pedidos.length === 0) return <Vazio icone="material" titulo="Nenhum pedido entregue ainda" texto="Quando um pedido chega à frente de serviço, ele aparece aqui." />
  const entregueEm = (p) => entrouEm(p.historico, ENTREGUE)
  return (
    <Bloco titulo={`${pedidos.length} pedido${pedidos.length > 1 ? 's' : ''} entregue${pedidos.length > 1 ? 's' : ''}`}>
      {[...pedidos].sort((a, b) => (entregueEm(b) ?? '').localeCompare(entregueEm(a) ?? '')).map((p) => {
        const prazo = prazoAteAlmoxarifado(p.historico)
        return (
          <div key={p.id} className="linha-item">
            <div className="corpo">
              <div className="titulo">{p.material_nome}</div>
              <div className="meta">
                <span>{p.frente}</span>
                {p.fornecedor_nome && <span>{p.fornecedor_nome}</span>}
                <span>entregue em {dataBR(entregueEm(p))}</span>
                {prazo !== null && <span>do pedido ao almoxarifado: {prazo} dia{prazo === 1 ? '' : 's'}</span>}
              </div>
              {recebimentoComProblema(p) && <div className="etiquetas"><Etiqueta cor="aten">Recebido com problema{p.avarias ? `: ${p.avarias}` : ''}</Etiqueta></div>}
              {p.observacao_recebimento && <div className="meta"><span>Obs.: {p.observacao_recebimento}</span></div>}
            </div>
            <div className="num-dir">{quantidadeComUnidade(p.quantidade, p.unidade)}</div>
          </div>
        )
      })}
    </Bloco>
  )
}

// ── Folha que sobe de baixo (formulários) ────────────────────
// Fecha com Esc, com o × ou com um clique que começa E termina no fundo
// (arrastar de dentro de um campo para fora não fecha nem perde o digitado).
// Enquanto aberta, o Tab fica dentro dela; ao fechar, o foco volta para onde estava.
const FOCAVEIS = 'button:not([disabled]), input, select, textarea, [href], [tabindex]:not([tabindex="-1"])'

// Exportada: o Planejamento usa a mesma folha (o lugar certo dela é components/).
export function Folha({ titulo, onFechar, children }) {
  const folha = useRef(null)
  const comecouNoFundo = useRef(false)
  const fecharAtual = useRef(onFechar)
  useEffect(() => { fecharAtual.current = onFechar })
  // Lido ao montar, antes do autoFocus do primeiro campo roubar o foco.
  const [antes] = useState(() => document.activeElement)
  const montada = useRef(false)

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === 'Escape') { fecharAtual.current(); return }
      if (e.key !== 'Tab' || !folha.current) return
      const itens = [...folha.current.querySelectorAll(FOCAVEIS)]
      if (itens.length === 0) return
      const primeiro = itens[0]
      const ultimo = itens[itens.length - 1]
      const dentro = folha.current.contains(document.activeElement)
      if (e.shiftKey && (document.activeElement === primeiro || !dentro)) { e.preventDefault(); ultimo.focus() }
      else if (!e.shiftKey && (document.activeElement === ultimo || !dentro)) { e.preventDefault(); primeiro.focus() }
    }
    window.addEventListener('keydown', tecla)
    montada.current = true
    return () => {
      window.removeEventListener('keydown', tecla)
      montada.current = false
      // Devolve o foco só se fechou de verdade (o modo de desenvolvimento do React
      // desmonta e monta de novo na hora, e isso não pode tirar o foco do campo).
      queueMicrotask(() => { if (!montada.current && antes?.isConnected) antes.focus() })
    }
  }, [antes])

  return (
    <div className="folha-fundo"
      onMouseDown={(e) => { comecouNoFundo.current = e.target === e.currentTarget }}
      onClick={(e) => { if (comecouNoFundo.current && e.target === e.currentTarget) onFechar() }}>
      <div ref={folha} className="folha" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="folha-cab">
          <h2>{titulo}</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

const soNumero = (texto) => texto.replace(/[^0-9,]/g, '')

function NovoPedido({ catalogo, onCriar, onFechar }) {
  const [dados, setDados] = useState({ material_id: '', quantidade: '', frente: '', prioridade: 'Normal' })
  const [tocados, setTocados] = useState({})
  const erros = errosDoNovoPedido(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]
  const unidade = catalogo.find((m) => m.id === dados.material_id)?.unidade

  function enviar(e) {
    e.preventDefault()
    setTocados({ material_id: true, quantidade: true, frente: true })
    if (Object.keys(erros).length === 0) onCriar(dados)
  }

  return (
    <Folha titulo="Novo pedido" onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label className="rotulo" htmlFor="ped-material">Material</label>
          <select id="ped-material" className="campo-claro" value={dados.material_id} autoFocus
            aria-invalid={Boolean(mostrar('material_id'))} onChange={(e) => { mudar('material_id', e.target.value); tocar('material_id') }}
            onBlur={() => tocar('material_id')}>
            <option value="">Escolha do catálogo</option>
            {catalogo.map((m) => <option key={m.id} value={m.id}>{m.nome} ({m.unidade})</option>)}
          </select>
          {mostrar('material_id') && <span className="erro-campo">{erros.material_id}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="ped-qtd">Quantidade{unidade ? ` (${unidade})` : ''}</label>
          <input id="ped-qtd" className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="ex.: 50"
            value={dados.quantidade} aria-invalid={Boolean(mostrar('quantidade'))}
            onChange={(e) => mudar('quantidade', soNumero(e.target.value))} onBlur={() => tocar('quantidade')} />
          {mostrar('quantidade') && <span className="erro-campo">{erros.quantidade}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="ped-frente">Frente de serviço</label>
          <input id="ped-frente" className="campo-claro" placeholder="ex.: Banheiro suíte" value={dados.frente}
            aria-invalid={Boolean(mostrar('frente'))} onChange={(e) => mudar('frente', e.target.value)} onBlur={() => tocar('frente')} />
          {mostrar('frente') && <span className="erro-campo">{erros.frente}</span>}
        </div>
        <div className="campo">
          <span className="rotulo">Prioridade</span>
          <div className="botoes-escolha dois-botoes" role="group" aria-label="Prioridade">
            {PRIORIDADES_PEDIDO.map((pr) => (
              <button key={pr} type="button" aria-pressed={dados.prioridade === pr} onClick={() => mudar('prioridade', pr)}>{pr}</button>
            ))}
          </div>
        </div>
        <div className="acoes"><button type="submit" className="btn principal cheio">Criar pedido</button></div>
      </form>
    </Folha>
  )
}

function FolhaMover({ pedido, para, fornecedores, hoje, onConfirmar, onFechar }) {
  const [erro, setErro] = useState(null)
  function confirmar(dados) {
    const motivo = motivoParaNaoMover(pedido, para, dados)
    if (motivo) { setErro(motivo); return }
    onConfirmar(dados)
  }
  const resumo = <p className="folha-resumo">{pedido.material_nome} · {quantidadeComUnidade(pedido.quantidade, pedido.unidade)} · {pedido.frente}</p>
  const aviso = erro && <div className="faixa crit" role="alert">{erro}</div>
  const titulo = para === 'Comprado' ? 'Marcar como comprado' : para === 'No almoxarifado' ? 'Conferir o recebimento' : 'Entregar na frente'
  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      {resumo}
      {para === 'Comprado' && <FormComprado fornecedores={fornecedores} hoje={hoje} onConfirmar={confirmar} aviso={aviso} />}
      {para === 'No almoxarifado' && <FormRecebimento pedido={pedido} onConfirmar={confirmar} aviso={aviso} />}
      {para === ENTREGUE && <FormEntrega frenteAtual={pedido.frente} onConfirmar={confirmar} aviso={aviso} />}
    </Folha>
  )
}

function FormComprado({ fornecedores, hoje, onConfirmar, aviso }) {
  const [fornecedorId, setFornecedorId] = useState('')
  const [previsao, setPrevisao] = useState(hoje)
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); onConfirmar({ fornecedor_id: fornecedorId, previsao_entrega: previsao }) }}>
      <div className="campo">
        <label className="rotulo" htmlFor="ped-fornecedor">Fornecedor</label>
        <select id="ped-fornecedor" className="campo-claro" value={fornecedorId} autoFocus onChange={(e) => setFornecedorId(e.target.value)}>
          <option value="">Escolha o fornecedor</option>
          {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
        </select>
      </div>
      <div className="campo">
        <label className="rotulo" htmlFor="ped-previsao">Previsão de entrega</label>
        <input id="ped-previsao" type="date" className="campo-claro" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
      </div>
      {aviso}
      <div className="acoes"><button type="submit" className="btn principal cheio">Marcar como comprado</button></div>
    </form>
  )
}

function SimNao({ rotulo, valor, onMudar }) {
  return (
    <div className="campo">
      <span className="rotulo">{rotulo}</span>
      <div className="botoes-escolha dois-botoes" role="group" aria-label={rotulo}>
        <button type="button" aria-pressed={valor === true} onClick={() => onMudar(true)}>Sim</button>
        <button type="button" aria-pressed={valor === false} onClick={() => onMudar(false)}>Não</button>
      </div>
    </div>
  )
}

function FormRecebimento({ pedido, onConfirmar, aviso }) {
  // Já nasce com a quantidade pedida; a pessoa corrige se chegou diferente.
  const [qtdRecebida, setQtdRecebida] = useState(String(pedido.quantidade).replace('.', ','))
  const [qtdBate, setQtdBate] = useState(null)
  const [estadoOk, setEstadoOk] = useState(null)
  const [avarias, setAvarias] = useState('')
  const [observacao, setObservacao] = useState('')
  const [foto, setFoto] = useState(null)
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto) }, [foto])
  const temProblema = qtdBate === false || estadoOk === false
  const qtdInvalida = lerQuantidade(qtdRecebida) === null
  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault()
      onConfirmar({ qtd_recebida: qtdRecebida, qtd_bate_nf: qtdBate, estado_ok: estadoOk, avarias, observacao })
    }}>
      <div className="campo">
        <label className="rotulo" htmlFor="ped-qtd-recebida">Quantidade recebida ({pedido.unidade})</label>
        <input id="ped-qtd-recebida" className="campo-claro" inputMode="decimal" autoComplete="off" autoFocus
          value={qtdRecebida} aria-invalid={qtdInvalida} onChange={(e) => setQtdRecebida(soNumero(e.target.value))} />
        {qtdInvalida && <span className="erro-campo">A quantidade recebida precisa ser um número maior que zero.</span>}
        <span className="nota-rodape" style={{ display: 'block' }}>É o que entra no estoque.</span>
      </div>
      <SimNao rotulo="A quantidade bate com a nota fiscal?" valor={qtdBate} onMudar={setQtdBate} />
      <SimNao rotulo="O material chegou em perfeito estado?" valor={estadoOk} onMudar={setEstadoOk} />
      <div className="campo">
        <label className="rotulo" htmlFor="ped-avarias">Avarias ou diferença {temProblema ? '(descreva)' : '(se houver)'}</label>
        <textarea id="ped-avarias" value={avarias} onChange={(e) => setAvarias(e.target.value)} placeholder="ex.: vieram 10 barras, a nota diz 12" style={{ minHeight: 64 }} />
      </div>
      <div className="campo">
        <label className="rotulo" htmlFor="ped-observacao">Observação (se houver)</label>
        <textarea id="ped-observacao" value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="ex.: guardado no quarto dos fundos" style={{ minHeight: 64 }} />
      </div>
      <div className="campo">
        <label className="rotulo" htmlFor="ped-foto">Foto da nota fiscal</label>
        <input id="ped-foto" type="file" accept="image/*" capture="environment"
          onChange={(e) => { const f = e.target.files?.[0]; setFoto(f ? URL.createObjectURL(f) : null) }} />
        {foto && <img className="foto-nf" src={foto} alt="Prévia da foto da nota fiscal" />}
        <span className="nota-rodape" style={{ display: 'block' }}>Por enquanto a foto só aparece aqui; ela passa a ser guardada quando o banco for ligado.</span>
      </div>
      {temProblema && <div className="faixa info">Um "não" marca o pedido com alerta de recebimento.</div>}
      {aviso}
      <div className="acoes"><button type="submit" className="btn principal cheio">Confirmar recebimento</button></div>
    </form>
  )
}

function FormEntrega({ frenteAtual, onConfirmar, aviso }) {
  const [frente, setFrente] = useState(frenteAtual)
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); onConfirmar({ frente }) }}>
      <div className="campo">
        <label className="rotulo" htmlFor="ped-frente-entrega">Frente de aplicação</label>
        <input id="ped-frente-entrega" className="campo-claro" value={frente} autoFocus onChange={(e) => setFrente(e.target.value)} />
      </div>
      {aviso}
      <div className="acoes"><button type="submit" className="btn principal cheio">Confirmar entrega</button></div>
    </form>
  )
}

// ── Estoque ──────────────────────────────────────────────────
function Estoque({ insumos, onAbrir }) {
  const [busca, setBusca] = useState('')
  const [soCriticos, setSoCriticos] = useState(false)
  if (insumos.length === 0) {
    return (
      <Vazio icone="material" titulo="Nenhum material no estoque desta obra"
        texto='O estoque se forma sozinho: quando um pedido chega em "No almoxarifado", a quantidade recebida entra aqui.' />
    )
  }
  const lista = filtrarInsumos(insumos, { busca, soCriticos })
  return (
    <>
      <div className="estoque-filtros">
        <input className="campo-claro" type="search" aria-label="Buscar material" placeholder="Buscar material"
          value={busca} onChange={(e) => setBusca(e.target.value)} />
        <button type="button" className="btn pequeno" aria-pressed={soCriticos} onClick={() => setSoCriticos((v) => !v)}>
          Só críticos
        </button>
      </div>
      <Bloco titulo={`${lista.length} de ${insumos.length} insumo${insumos.length > 1 ? 's' : ''}`}>
        {lista.length === 0 ? (
          <div className="bloco-corpo">{soCriticos && !busca ? 'Nenhum insumo crítico. Tudo acima do mínimo.' : 'Nenhum material com esse nome.'}</div>
        ) : (
          <div className="tabela-rola">
            <table className="tabela">
              <thead>
                <tr><th>Insumo</th><th className="num">Saldo</th><th className="num">Mínimo</th><th>Situação</th></tr>
              </thead>
              <tbody>
                {lista.map((i) => (
                  <tr key={i.id} className={i.critico ? 'critica' : ''}>
                    <td>
                      <button type="button" className="link-insumo" onClick={() => onAbrir(i)} disabled={i.salvando}>
                        {i.material_nome}
                      </button>
                    </td>
                    <td className="num">{quantidadeComUnidade(i.saldo, i.unidade)}</td>
                    <td className="num">{quantidadeComUnidade(i.saldo_minimo, i.unidade)}</td>
                    <td>{i.critico ? <Etiqueta cor="crit">Crítico</Etiqueta> : <Etiqueta cor="ok">Ok</Etiqueta>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Bloco>
      <p className="nota-rodape">Toque no nome do material para ver as entradas e saídas.</p>
    </>
  )
}

function Historico({ insumo, onFechar }) {
  const { data, erro, carregando, recarregar } = useCarga(() => listarMovimentos(insumo.id))
  return (
    <Folha titulo={insumo.material_nome} onFechar={onFechar}>
      <p className="folha-resumo">
        Saldo: <b>{quantidadeComUnidade(insumo.saldo, insumo.unidade)}</b> · mínimo {quantidadeComUnidade(insumo.saldo_minimo, insumo.unidade)}
      </p>
      {carregando && <p className="nota-rodape">Carregando…</p>}
      {erro && (
        <div className="faixa crit" role="alert">
          <span>Não foi possível carregar o histórico. {erro}</span>
          <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
        </div>
      )}
      {data && data.length === 0 && <p className="nota-rodape">Nenhuma entrada ou saída ainda.</p>}
      {data && data.length > 0 && (
        <div className="movimentos">
          {data.map((m) => (
            <div key={m.id} className="movimento">
              <div className="corpo">
                <div className="etiquetas">
                  <Etiqueta cor={m.tipo === 'Entrada' ? 'ok' : 'neutra'}>{m.tipo}</Etiqueta>
                  <span className="meta">{dataBR(m.data)} · {m.origem === 'Pedido' ? 'pelo pedido' : 'baixa manual'}</span>
                </div>
                <div className="meta">{m.frente}{m.observacao ? ` · ${m.observacao}` : ''}</div>
              </div>
              <div className="num-dir">{m.tipo === 'Entrada' ? '+' : '−'}{quantidadeComUnidade(m.quantidade, insumo.unidade)}</div>
            </div>
          ))}
        </div>
      )}
    </Folha>
  )
}

function BaixaDeEstoque({ insumos, hoje, onBaixar, onFechar }) {
  const comSaldo = insumosComSaldo(insumos)
  const [dados, setDados] = useState({ insumo_id: '', quantidade: '', frente: '', data: hoje, observacao: '' })
  const [tocados, setTocados] = useState({})
  const insumo = insumos.find((i) => i.id === dados.insumo_id)
  const erros = errosDaBaixa(dados, insumo?.saldo, hoje)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]

  function enviar(e) {
    e.preventDefault()
    setTocados({ insumo_id: true, quantidade: true, frente: true, data: true })
    if (Object.keys(erros).length === 0) onBaixar(dados)
  }

  return (
    <Folha titulo="Baixa de estoque" onFechar={onFechar}>
      {comSaldo.length === 0 ? (
        <p className="folha-resumo">Não há material com saldo no estoque desta obra.</p>
      ) : (
        <form onSubmit={enviar} noValidate>
          <div className="campo">
            <label className="rotulo" htmlFor="bx-insumo">Insumo</label>
            <select id="bx-insumo" className="campo-claro" value={dados.insumo_id} autoFocus
              aria-invalid={Boolean(mostrar('insumo_id'))} onChange={(e) => { mudar('insumo_id', e.target.value); tocar('insumo_id') }}
              onBlur={() => tocar('insumo_id')}>
              <option value="">Escolha o material</option>
              {comSaldo.map((i) => <option key={i.id} value={i.id}>{i.material_nome} (tem {quantidadeComUnidade(i.saldo, i.unidade)})</option>)}
            </select>
            {mostrar('insumo_id') && <span className="erro-campo">{erros.insumo_id}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="bx-qtd">Quantidade{insumo ? ` (${insumo.unidade})` : ''}</label>
            <input id="bx-qtd" className="campo-claro" inputMode="decimal" autoComplete="off" placeholder="ex.: 4"
              value={dados.quantidade} aria-invalid={Boolean(mostrar('quantidade'))}
              onChange={(e) => { mudar('quantidade', soNumero(e.target.value)); tocar('quantidade') }} onBlur={() => tocar('quantidade')} />
            {mostrar('quantidade') && <span className="erro-campo">{erros.quantidade}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="bx-frente">Frente de serviço</label>
            <input id="bx-frente" className="campo-claro" placeholder="ex.: Banheiro suíte" value={dados.frente}
              aria-invalid={Boolean(mostrar('frente'))} onChange={(e) => mudar('frente', e.target.value)} onBlur={() => tocar('frente')} />
            {mostrar('frente') && <span className="erro-campo">{erros.frente}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="bx-data">Data</label>
            <input id="bx-data" type="date" className="campo-claro" value={dados.data} max={hoje}
              aria-invalid={Boolean(mostrar('data'))} onChange={(e) => mudar('data', e.target.value)} onBlur={() => tocar('data')} />
            {mostrar('data') && <span className="erro-campo">{erros.data}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="bx-obs">Observação (se houver)</label>
            <textarea id="bx-obs" value={dados.observacao} onChange={(e) => mudar('observacao', e.target.value)} placeholder="ex.: ramal da pia" style={{ minHeight: 64 }} />
          </div>
          <div className="acoes"><button type="submit" className="btn principal cheio">Dar baixa</button></div>
        </form>
      )}
    </Folha>
  )
}
