// Qualidade → aba FVS (Ficha de Verificação de Serviço), da obra escolhida.
// Três partes: Vistorias (o checklist aplicado num ambiente), Não conformidades
// (o tratamento do que deu NC) e Modelos (os checklists; só o gestor edita).
// A tela muda na hora (otimista) e desfaz se a camada de dados recusar.
import { useRef, useState } from 'react'
import {
  listarModelosFvs, salvarModeloFvs, listarVistoriasFvs, criarVistoriaFvs, responderItemFvs,
  registrarNaoConformidade, finalizarVistoriaFvs, listarNaoConformidades, moverNaoConformidade,
} from '../lib/dados'
import {
  numerarItens, totalDeItens, progressoDaVistoria, contadoresDaFvs, errosDaNovaVistoria, errosDaNC, errosDoModelo,
  passosDaNC, diasEmAberto, ncEmAberto, ordenarNCs, vistoriaConcluida, textoDaTimeline,
} from '../lib/fvs'
import { CATEGORIAS_FVS, GRUPOS_FVS, RESPOSTAS_FVS, SEVERIDADES_NC } from '../lib/situacoes'
import { hojeIso, dataBR, dataHoraCurta, momentoLocal } from '../lib/formato'
import { Bloco, Etiqueta, Numero, Carregando, Vazio, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'
import { Folha } from './materiais'

const PARTES = ['Vistorias', 'Não conformidades', 'Modelos']
let provisorios = 0

export function Fvs({ avisar, perfil }) {
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    modelos: listarModelosFvs(), vistorias: listarVistoriasFvs(), ncs: listarNaoConformidades(),
  }))
  if (carregando) return <Carregando />
  if (erro) {
    return (
      <div className="faixa crit" role="alert">
        <span>Não foi possível carregar as FVS desta obra. {erro}</span>
        <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
      </div>
    )
  }
  return <FvsDaObra inicial={data} avisar={avisar} perfil={perfil} />
}

function FvsDaObra({ inicial, avisar, perfil }) {
  const gestor = perfil.role === 'Gestor'
  const [parte, setParte] = useState('Vistorias')
  const [modelos, setModelos] = useState(inicial.modelos)
  const [vistorias, setVistorias] = useState(inicial.vistorias)
  const [ncs, setNcs] = useState(inicial.ncs)
  const [abertaId, setAbertaId] = useState(null) // vistoria com o checklist aberto
  // { tipo: 'nova-vistoria' } | { tipo: 'registrar-nc', vistoria, item } | { tipo: 'nc', id } | { tipo: 'modelo', modelo? }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)

  const trocaVistoria = (v) => setVistorias((vs) => vs.map((x) => (x.id === v.id ? v : x)))
  const trocaNC = (id, nova) => setNcs((ns) => ns.map((x) => (x.id === id ? nova : x)))

  async function criarVistoria(dados) {
    const { data: v, erro } = await criarVistoriaFvs(dados, perfil.id)
    if (erro) return erro
    setVistorias((vs) => [v, ...vs])
    fechar()
    setAbertaId(v.id)
    avisar('Vistoria aberta: marque cada item')
    return null
  }

  async function responder(v, itemId, resposta) {
    trocaVistoria({ ...v, respostas: { ...v.respostas, [itemId]: resposta } })
    const { data: salva, erro } = await responderItemFvs(v.id, itemId, resposta)
    if (erro) { trocaVistoria(v); avisar(erro); return }
    trocaVistoria(salva)
  }

  async function registrarNC(v, item, dados) {
    const provisoria = {
      ...dados, id: `provisorio-${++provisorios}`, codigo: 'NC-…', vistoria_id: v.id, item_id: item.id, titulo: item.titulo,
      situacao: 'Aberta', data_abertura: hojeIso(), data_fechamento: null, ambiente: v.ambiente, modelo_codigo: v.modelo_codigo,
      timeline: [{ situacao: 'Aberta', texto: `Aberta na vistoria ${v.modelo_codigo}`, por: perfil.nome, quando: momentoLocal(new Date()) }],
      salvando: true,
    }
    trocaVistoria({ ...v, respostas: { ...v.respostas, [item.id]: 'NC' } })
    setNcs((ns) => [...ns, provisoria])
    fechar()
    const { data, erro } = await registrarNaoConformidade(v.id, item.id, dados, perfil.id)
    if (erro) {
      trocaVistoria(v)
      setNcs((ns) => ns.filter((n) => n.id !== provisoria.id))
      avisar(`Não conformidade não salva: ${erro}`)
      return
    }
    trocaVistoria(data.vistoria)
    trocaNC(provisoria.id, data.nc)
    avisar(`${data.nc.codigo} aberta`)
  }

  async function finalizar(v) {
    trocaVistoria({ ...v, situacao: 'Concluída', data_conclusao: hojeIso() })
    const { data: salva, erro } = await finalizarVistoriaFvs(v.id)
    if (erro) { trocaVistoria(v); avisar(erro); return }
    trocaVistoria(salva)
    avisar('Vistoria concluída')
  }

  async function moverNC(nc, para, dados) {
    const passo = { situacao: para, texto: textoDaTimeline(nc, para, dados), por: perfil.nome, quando: momentoLocal(new Date()) }
    trocaNC(nc.id, { ...nc, situacao: para, timeline: [...nc.timeline, passo], salvando: true })
    const { data: salva, erro } = await moverNaoConformidade(nc.id, para, dados, perfil.id)
    if (erro) { trocaNC(nc.id, nc); return erro }
    trocaNC(nc.id, salva)
    avisar(`${nc.codigo}: ${passo.texto}`)
    return null
  }

  async function salvarModelo(dados) {
    const { data: salvo, erro } = await salvarModeloFvs(dados)
    if (erro) return erro
    setModelos((ms) => (dados.id ? ms.map((m) => (m.id === salvo.id ? salvo : m)) : [...ms, salvo]))
    fechar()
    const antes = modelos.find((m) => m.id === dados.id)
    avisar(!dados.id ? `${salvo.codigo} criado` : antes?.versao === salvo.versao ? 'Nada mudou: o modelo continua na mesma versão' : `${salvo.codigo} salvo (versão ${salvo.versao})`)
    return null
  }

  const aberta = vistorias.find((v) => v.id === abertaId)
  const ncAberta = folha?.tipo === 'nc' ? ncs.find((n) => n.id === folha.id) : null

  if (aberta) {
    return (
      <>
        <Checklist v={aberta} ncs={ncs.filter((n) => n.vistoria_id === aberta.id)} onVoltar={() => setAbertaId(null)}
          onResponder={responder} onPedirNC={(item) => setFolha({ tipo: 'registrar-nc', vistoria: aberta, item })}
          onAbrirNC={(nc) => setFolha({ tipo: 'nc', id: nc.id })} onFinalizar={finalizar} />
        {folha?.tipo === 'registrar-nc' && (
          <RegistrarNC item={folha.item} sugestoes={[...new Set(ncs.map((n) => n.responsavel))]}
            onSalvar={(dados) => registrarNC(folha.vistoria, folha.item, dados)} onFechar={fechar} />
        )}
        {ncAberta && <DetalheNC nc={ncAberta} gestor={gestor} onMover={moverNC} onFechar={fechar} />}
      </>
    )
  }

  const conta = contadoresDaFvs(vistorias, ncs)
  return (
    <>
      <div className="numeros kpis-borda">
        <Numero rotulo="% conforme" valor={conta.conformidade === null ? '—' : `${conta.conformidade}%`} cor="ok"
          extra={conta.conformidade === null ? 'sem item verificado' : 'OK ÷ (OK + NC)'} />
        <Numero rotulo="NCs abertas" valor={conta.ncsAbertas} cor="crit" onClick={() => setParte('Não conformidades')} />
        <Numero rotulo="Vistorias concluídas" valor={conta.concluidas} cor="ok" />
        <Numero rotulo="Em andamento" valor={conta.emAndamento} cor="aten" />
      </div>
      <div className="segmentos sub-partes" role="tablist" aria-label="Parte da FVS">
        {PARTES.map((p) => <button key={p} type="button" role="tab" aria-selected={parte === p} aria-pressed={parte === p} onClick={() => setParte(p)}>{p}</button>)}
      </div>

      {parte === 'Vistorias' && (
        <Vistorias vistorias={vistorias} ncs={ncs} temModelo={modelos.length > 0}
          onNova={() => setFolha({ tipo: 'nova-vistoria' })} onAbrir={(v) => setAbertaId(v.id)} onIrModelos={() => setParte('Modelos')} />
      )}
      {parte === 'Não conformidades' && <ListaNCs ncs={ncs} onAbrir={(nc) => setFolha({ tipo: 'nc', id: nc.id })} />}
      {parte === 'Modelos' && (
        <Modelos modelos={modelos} gestor={gestor} onNovo={() => setFolha({ tipo: 'modelo' })}
          onAbrir={(m) => setFolha({ tipo: 'modelo', modelo: m })} />
      )}

      {folha?.tipo === 'nova-vistoria' && <NovaVistoria modelos={modelos} onCriar={criarVistoria} onFechar={fechar} />}
      {ncAberta && <DetalheNC nc={ncAberta} gestor={gestor} onMover={moverNC} onFechar={fechar} />}
      {folha?.tipo === 'modelo' && <FolhaModelo modelo={folha.modelo} gestor={gestor} onSalvar={salvarModelo} onFechar={fechar} />}
    </>
  )
}

// ── Barra de progresso: verde OK, vermelho NC, cinza-escuro N.A., claro pendente ──
function BarraFvs({ p, grande }) {
  const pct = (n) => `${p.total ? (n / p.total) * 100 : 0}%`
  return (
    <div className={`barra-fvs ${grande ? 'grande' : ''}`} role="img"
      aria-label={`${p.ok} OK, ${p.nc} NC, ${p.na} não se aplica, ${p.pendentes} a verificar`}>
      <i className="ok" style={{ width: pct(p.ok) }} />
      <i className="nc" style={{ width: pct(p.nc) }} />
      <i className="na" style={{ width: pct(p.na) }} />
    </div>
  )
}

const textoConformidade = (p) => (p.conformidade === null ? '—' : `${p.conformidade}%`)

// ── Vistorias ────────────────────────────────────────────────
function Vistorias({ vistorias, ncs, temModelo, onNova, onAbrir, onIrModelos }) {
  if (vistorias.length === 0) {
    return (
      <Vazio icone="qualidade" titulo="Nenhuma vistoria de FVS nesta obra"
        texto={temModelo ? 'Escolha um modelo de ficha e o ambiente; depois marque cada item como OK, NC ou N.A.' : 'Primeiro crie um modelo de ficha, na parte Modelos.'}>
        {temModelo
          ? <button type="button" className="btn principal" onClick={onNova}><Icon nome="mais1" />Fazer a primeira vistoria</button>
          : <button type="button" className="btn principal" onClick={onIrModelos}>Ir para Modelos</button>}
      </Vazio>
    )
  }
  return (
    <>
      <div className="acoes"><button type="button" className="btn principal" onClick={onNova}><Icon nome="mais1" />Nova vistoria</button></div>
      <Bloco titulo={`${vistorias.length} vistoria${vistorias.length > 1 ? 's' : ''}`}>
        {vistorias.map((v) => {
          const p = progressoDaVistoria(v.grupos, v.respostas)
          const abertas = ncs.filter((n) => n.vistoria_id === v.id && ncEmAberto(n)).length
          return (
            <button key={v.id} type="button" className="linha-item linha-vistoria" onClick={() => onAbrir(v)}>
              <div className="corpo">
                <div className="titulo">{v.modelo_codigo} · {v.modelo_nome}</div>
                <div className="meta">
                  <span>{v.ambiente}</span><span>{dataBR(v.data)}</span>{v.inspetor && <span>{v.inspetor}</span>}
                </div>
                <BarraFvs p={p} />
                <div className="etiquetas">
                  <Etiqueta lista="vistoria_fvs" valor={v.situacao}>{vistoriaConcluida(v) ? '✓ Concluída' : 'Em andamento'}</Etiqueta>
                  <span className="meta-pequena">{p.verificados} de {p.total} itens verificados</span>
                  {abertas > 0 && <Etiqueta cor="crit">{abertas} NC em aberto</Etiqueta>}
                </div>
              </div>
              <div className="num-dir">{textoConformidade(p)}<small>conforme</small></div>
            </button>
          )
        })}
      </Bloco>
    </>
  )
}

function NovaVistoria({ modelos, onCriar, onFechar }) {
  const [dados, setDados] = useState({ modelo_id: '', ambiente: '', data: hojeIso() })
  const [tocados, setTocados] = useState({})
  const [erro, setErro] = useState(null)
  const erros = errosDaNovaVistoria(dados)
  const mudar = (c, v) => setDados((d) => ({ ...d, [c]: v }))
  const mostrar = (c) => tocados[c] && erros[c]
  const modelo = modelos.find((m) => m.id === dados.modelo_id)

  // Trava em ref: um duplo clique rápido passaria antes de a folha fechar e criaria duas.
  const travado = useRef(false)

  async function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ modelo_id: true, ambiente: true, data: true })
    if (Object.keys(erros).length) return
    travado.current = true
    const motivo = await onCriar(dados)
    travado.current = false
    setErro(motivo)
  }

  return (
    <Folha titulo="Nova vistoria" onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label className="rotulo" htmlFor="vf-modelo">Modelo de FVS</label>
          <select id="vf-modelo" className="campo-claro" value={dados.modelo_id} autoFocus aria-invalid={Boolean(mostrar('modelo_id'))}
            onChange={(e) => { mudar('modelo_id', e.target.value); setTocados((t) => ({ ...t, modelo_id: true })) }}>
            <option value="">Escolha o modelo</option>
            {modelos.map((m) => <option key={m.id} value={m.id}>{m.codigo} · {m.nome}</option>)}
          </select>
          {mostrar('modelo_id') && <span className="erro-campo">{erros.modelo_id}</span>}
          {modelo && <span className="dica-campo">{totalDeItens(modelo.grupos)} itens · versão {modelo.versao}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="vf-ambiente">Ambiente</label>
          <input id="vf-ambiente" className="campo-claro" value={dados.ambiente} placeholder="ex.: Banheiro social · Térreo"
            aria-invalid={Boolean(mostrar('ambiente'))} onChange={(e) => mudar('ambiente', e.target.value)}
            onBlur={() => setTocados((t) => ({ ...t, ambiente: true }))} />
          {mostrar('ambiente') && <span className="erro-campo">{erros.ambiente}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="vf-data">Data da vistoria</label>
          <input id="vf-data" type="date" className="campo-claro" value={dados.data} aria-invalid={Boolean(mostrar('data'))}
            onChange={(e) => mudar('data', e.target.value)} />
          {mostrar('data') && <span className="erro-campo">{erros.data}</span>}
        </div>
        {erro && <div className="faixa crit" role="alert">{erro}</div>}
        <div className="acoes"><button type="submit" className="btn principal cheio">Abrir o checklist</button></div>
      </form>
    </Folha>
  )
}

// ── O checklist ──────────────────────────────────────────────
function Checklist({ v, ncs, onVoltar, onResponder, onPedirNC, onAbrirNC, onFinalizar }) {
  const p = progressoDaVistoria(v.grupos, v.respostas)
  const travada = vistoriaConcluida(v)
  const itens = numerarItens(v.grupos)
  const grupos = [...new Set(itens.map((i) => i.grupo))]

  return (
    <>
      <div className="checklist-cab">
        <button type="button" className="btn pequeno" onClick={onVoltar}><Icon nome="voltar" />Vistorias</button>
        <div className="corpo">
          <h2>{v.modelo_codigo} · {v.modelo_nome}</h2>
          <div className="meta"><span>{v.ambiente}</span><span>{dataBR(v.data)}</span>{v.inspetor && <span>{v.inspetor}</span>}<span>versão {v.modelo_versao}</span></div>
        </div>
        {travada && <span className="selo-concluida">✓ Concluída</span>}
      </div>

      <div className="progresso-fvs">
        <BarraFvs p={p} grande />
        <div className="progresso-texto">
          <span><b>{p.verificados} de {p.total}</b> itens verificados</span>
          <span>Conformidade <b>{textoConformidade(p)}</b></span>
        </div>
      </div>

      {grupos.map((g, gi) => (
        <Bloco key={g} titulo={`${gi + 1}. ${g}`}>
          {itens.filter((i) => i.grupo === g).map((i) => {
            const r = v.respostas[i.id]
            const nc = ncs.find((n) => n.item_id === i.id)
            return (
              <div key={i.id} className={`item-fvs ${r ? `resp-${r === 'N.A.' ? 'na' : r.toLowerCase()}` : ''}`}>
                <div className="corpo">
                  <span className="item-num">{i.numero}</span>
                  <span className="item-titulo">{i.titulo}</span>
                  {nc && (
                    <button type="button" className="link-nc" onClick={() => onAbrirNC(nc)} disabled={nc.salvando}>
                      {nc.codigo} · {nc.situacao}
                    </button>
                  )}
                </div>
                <div className="respostas" role="group" aria-label={`Item ${i.numero}`}>
                  {RESPOSTAS_FVS.map((op) => (
                    <button key={op} type="button" className={`resp ${op === 'N.A.' ? 'na' : op.toLowerCase()}`} aria-pressed={r === op}
                      disabled={travada || Boolean(nc)}
                      onClick={() => (op === 'NC' ? onPedirNC(i) : onResponder(v, i.id, op))}>
                      {op}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </Bloco>
      ))}

      {!travada && (
        <div className="finalizar-fvs">
          <button type="button" className="btn principal cheio" disabled={p.pendentes > 0} onClick={() => onFinalizar(v)}>Finalizar vistoria</button>
          {p.pendentes > 0 && <p className="dica-campo">Falta{p.pendentes > 1 ? 'm' : ''} {p.pendentes} {p.pendentes > 1 ? 'itens' : 'item'} para poder finalizar.</p>}
        </div>
      )}
      {travada && <p className="nota-rodape">Concluída em {dataBR(v.data_conclusao)}. A vistoria fica só para leitura; as NCs seguem na lista de não conformidades.</p>}
    </>
  )
}

// ── Fotos (prévia local; sem upload por enquanto) ────────────
function CampoFotos({ id, fotos, onMudar }) {
  return (
    <div className="campo">
      <span className="rotulo">Fotos</span>
      {fotos.length > 0 && (
        <div className="fotos">
          {fotos.map((f, n) => (
            <div key={f} className="foto">
              <img src={f} alt={`Foto ${n + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button type="button" className="tirar-foto" aria-label={`Tirar a foto ${n + 1}`} onClick={() => onMudar(fotos.filter((x) => x !== f))}>×</button>
            </div>
          ))}
        </div>
      )}
      <label className="btn cheio foto-botao" htmlFor={id}><Icon nome="camera" />{fotos.length ? 'Mais uma foto' : 'Tirar foto'}</label>
      <input id={id} className="foto-input" type="file" accept="image/*" capture="environment" multiple
        onChange={(e) => { const novas = [...(e.target.files ?? [])].map((f) => URL.createObjectURL(f)); onMudar([...fotos, ...novas]); e.target.value = '' }} />
      <span className="dica-campo">Por enquanto as fotos ficam só nesta sessão; passam a ser guardadas quando o banco for ligado.</span>
    </div>
  )
}

function RegistrarNC({ item, sugestoes, onSalvar, onFechar }) {
  const [dados, setDados] = useState({ descricao: '', solucao: '', severidade: '', responsavel: '', fotos: [] })
  const [tocados, setTocados] = useState({})
  const erros = errosDaNC(dados)
  const mudar = (c, v) => setDados((d) => ({ ...d, [c]: v }))
  const mostrar = (c) => tocados[c] && erros[c]

  // Trava em ref: um duplo clique rápido passaria antes de a folha fechar e criaria duas.
  const travado = useRef(false)

  function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ descricao: true, severidade: true, responsavel: true })
    if (Object.keys(erros).length > 0) return
    travado.current = true
    onSalvar(dados)
  }

  return (
    <Folha titulo="Não conformidade" onFechar={onFechar}>
      <p className="folha-resumo"><b>{item.numero}</b> · {item.titulo}</p>
      <form onSubmit={enviar} noValidate>
        <CampoFotos id="nc-fotos" fotos={dados.fotos} onMudar={(f) => mudar('fotos', f)} />
        <div className="campo">
          <label className="rotulo" htmlFor="nc-descricao">O problema</label>
          <textarea id="nc-descricao" value={dados.descricao} autoFocus style={{ minHeight: 72 }} aria-invalid={Boolean(mostrar('descricao'))}
            placeholder="ex.: Canto sem tela de reforço" onChange={(e) => mudar('descricao', e.target.value)}
            onBlur={() => setTocados((t) => ({ ...t, descricao: true }))} />
          {mostrar('descricao') && <span className="erro-campo">{erros.descricao}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="nc-solucao">Solução proposta (se houver)</label>
          <textarea id="nc-solucao" value={dados.solucao} style={{ minHeight: 64 }} onChange={(e) => mudar('solucao', e.target.value)} />
        </div>
        <div className="campo">
          <span className="rotulo">Severidade</span>
          <div className="botoes-escolha tres-botoes severidade" role="group" aria-label="Severidade">
            {SEVERIDADES_NC.map((s) => (
              <button key={s} type="button" className={`sev-${s === 'Média' ? 'media' : s.toLowerCase()}`} aria-pressed={dados.severidade === s}
                onClick={() => { mudar('severidade', s); setTocados((t) => ({ ...t, severidade: true })) }}>{s}</button>
            ))}
          </div>
          {mostrar('severidade') && <span className="erro-campo">{erros.severidade}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="nc-responsavel">Responsável pela correção</label>
          <input id="nc-responsavel" className="campo-claro" value={dados.responsavel} list="nc-responsaveis" autoComplete="off"
            placeholder="ex.: Hidráulica Gota" aria-invalid={Boolean(mostrar('responsavel'))}
            onChange={(e) => mudar('responsavel', e.target.value)} onBlur={() => setTocados((t) => ({ ...t, responsavel: true }))} />
          <datalist id="nc-responsaveis">{sugestoes.map((r) => <option key={r} value={r} />)}</datalist>
          {mostrar('responsavel') && <span className="erro-campo">{erros.responsavel}</span>}
        </div>
        <div className="acoes"><button type="submit" className="btn principal cheio">Marcar NC e abrir a não conformidade</button></div>
      </form>
    </Folha>
  )
}

// ── Não conformidades ────────────────────────────────────────
const FILTROS_NC = ['Em aberto', 'Fechadas', 'Todas']

function ListaNCs({ ncs, onAbrir }) {
  const hoje = hojeIso()
  const [filtro, setFiltro] = useState('Em aberto')
  if (ncs.length === 0) {
    return <Vazio icone="qualidade" titulo="Nenhuma não conformidade nesta obra" texto="Quando um item da vistoria é marcado NC, a não conformidade aparece aqui para ser tratada." />
  }
  const lista = ordenarNCs(ncs).filter((n) => filtro === 'Todas' || (filtro === 'Em aberto' ? ncEmAberto(n) : !ncEmAberto(n)))
  return (
    <>
      <div className="segmentos" role="group" aria-label="Quais não conformidades">
        {FILTROS_NC.map((f) => <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{f}</button>)}
      </div>
      <Bloco titulo={`${lista.length} não conformidade${lista.length === 1 ? '' : 's'}`}>
        {lista.length === 0 ? <div className="bloco-corpo">{filtro === 'Em aberto' ? 'Nenhuma em aberto. Tudo tratado.' : 'Nenhuma fechada ainda.'}</div> : lista.map((n) => {
          const dias = diasEmAberto(n, hoje)
          return (
            <button key={n.id} type="button" className="linha-item" disabled={n.salvando} onClick={() => onAbrir(n)}>
              <div className="corpo">
                <div className="titulo"><span className="codigo-nc">{n.codigo}</span> {n.titulo}</div>
                <div className="meta"><span>{n.ambiente}</span><span>{n.modelo_codigo}</span><span>{n.responsavel}</span></div>
                <div className="etiquetas">
                  <Etiqueta lista="nc" valor={n.situacao} />
                  <Etiqueta lista="severidade_nc" valor={n.severidade}>Severidade {n.severidade}</Etiqueta>
                </div>
              </div>
              <div className="num-dir">{dias}<small>{ncEmAberto(n) ? `dia${dias === 1 ? '' : 's'} em aberto` : `dia${dias === 1 ? '' : 's'} até fechar`}</small></div>
            </button>
          )
        })}
      </Bloco>
    </>
  )
}

function DetalheNC({ nc, gestor, onMover, onFechar }) {
  const hoje = hojeIso()
  const [reprovando, setReprovando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  // Aprovar ou reprovar a correção é do gestor; encaminhar e marcar corrigida, de quem está na obra.
  const passos = passosDaNC(nc.situacao).filter(() => gestor || nc.situacao !== 'Corrigida')

  async function mover(passo) {
    if (passo.reprovar && !reprovando) { setReprovando(true); setErro(null); return }
    setEnviando(true)
    const e = await onMover(nc, passo.para, passo.reprovar ? { motivo } : {})
    setEnviando(false)
    setErro(e)
    if (!e) { setReprovando(false); setMotivo('') }
  }

  return (
    <Folha titulo={nc.codigo} onFechar={onFechar}>
      <div className="etiquetas">
        <Etiqueta lista="nc" valor={nc.situacao} />
        <Etiqueta lista="severidade_nc" valor={nc.severidade}>Severidade {nc.severidade}</Etiqueta>
        <Etiqueta cor="neutra">{diasEmAberto(nc, hoje)} dia{diasEmAberto(nc, hoje) === 1 ? '' : 's'} {ncEmAberto(nc) ? 'em aberto' : 'até fechar'}</Etiqueta>
      </div>
      <p className="folha-texto"><b>{nc.titulo}</b></p>
      <div className="ficha ficha-folha">
        <div><span className="rotulo">Problema</span><b>{nc.descricao}</b></div>
        {nc.solucao && <div><span className="rotulo">Solução proposta</span><b>{nc.solucao}</b></div>}
        <div><span className="rotulo">Serviço / ambiente</span><b>{nc.modelo_codigo} · {nc.ambiente}</b></div>
        <div><span className="rotulo">Responsável</span><b>{nc.responsavel}</b></div>
      </div>
      {nc.fotos?.length > 0 && (
        <div className="fotos" style={{ marginTop: 12 }}>
          {nc.fotos.map((f, n) => <div key={f} className="foto"><img src={f} alt={`Foto ${n + 1} da ${nc.codigo}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>)}
        </div>
      )}

      {reprovando && (
        <div className="campo">
          <label className="rotulo" htmlFor="nc-motivo">Por que reprovou</label>
          <textarea id="nc-motivo" value={motivo} autoFocus style={{ minHeight: 64 }} placeholder="ex.: tela só em dois cantos"
            onChange={(e) => setMotivo(e.target.value)} />
        </div>
      )}
      {erro && <div className="faixa crit" role="alert">{erro}</div>}
      {passos.length > 0 && (
        <div className="folha-acoes">
          {passos.map((p) => (
            <button key={p.rotulo} type="button" className={`btn cheio ${p.reprovar ? '' : 'principal'}`} disabled={enviando || nc.salvando}
              onClick={() => mover(p)}>
              {p.reprovar && reprovando ? 'Confirmar reprovação' : p.rotulo}
            </button>
          ))}
          {reprovando && <button type="button" className="btn cheio" onClick={() => { setReprovando(false); setErro(null) }}>Cancelar</button>}
        </div>
      )}
      {!gestor && nc.situacao === 'Corrigida' && <p className="dica-campo">Aguardando o gestor aprovar ou reprovar a correção.</p>}

      <div className="campo">
        <span className="rotulo">Linha do tempo</span>
        <ol className="timeline">
          {nc.timeline.map((t, n) => (
            <li key={n}><Etiqueta lista="nc" valor={t.situacao} /><span>{t.texto}</span><small>{t.por ? `${t.por} · ` : ''}{dataHoraCurta(t.quando)}</small></li>
          ))}
        </ol>
      </div>
    </Folha>
  )
}

// ── Modelos ──────────────────────────────────────────────────
function Modelos({ modelos, gestor, onNovo, onAbrir }) {
  return (
    <>
      {gestor && <div className="acoes"><button type="button" className="btn principal" onClick={onNovo}><Icon nome="mais1" />Novo modelo</button></div>}
      {modelos.length === 0 ? (
        <Vazio icone="qualidade" titulo="Nenhum modelo de FVS" texto={gestor ? 'Crie o primeiro checklist: grupos (Pré-execução, Execução...) e os itens a verificar.' : 'Peça ao gestor para criar os modelos de ficha.'} />
      ) : (
        <Bloco titulo="Modelos de ficha" direita={<span className="rotulo">valem para todas as obras</span>}>
          {modelos.map((m) => (
            <button key={m.id} type="button" className="linha-item" onClick={() => onAbrir(m)}>
              <div className="corpo">
                <div className="titulo"><span className="codigo-nc">{m.codigo}</span> {m.nome}</div>
                <div className="meta"><span>{m.categoria}</span><span>versão {m.versao}</span><span>{m.grupos.length} grupo{m.grupos.length > 1 ? 's' : ''}</span></div>
              </div>
              <div className="num-dir">{totalDeItens(m.grupos)}<small>itens</small></div>
            </button>
          ))}
        </Bloco>
      )}
    </>
  )
}

let novosItens = 0
const itemNovo = () => ({ id: `novo-${++novosItens}`, titulo: '' })

function FolhaModelo({ modelo, gestor, onSalvar, onFechar }) {
  const [dados, setDados] = useState(() => (modelo
    ? structuredClone({ id: modelo.id, nome: modelo.nome, categoria: modelo.categoria, grupos: modelo.grupos })
    : { nome: '', categoria: '', grupos: [{ nome: GRUPOS_FVS[0], itens: [itemNovo()] }] }))
  const [tentou, setTentou] = useState(false)
  const [erro, setErro] = useState(null)
  const erros = errosDoModelo(dados)
  // Trava em ref: um duplo clique rápido passaria antes de a folha fechar e criaria dois.
  const travado = useRef(false)

  if (!gestor) {
    // Engenheiro de campo: só lê o modelo.
    return (
      <Folha titulo={`${modelo.codigo} · ${modelo.nome}`} onFechar={onFechar}>
        <p className="folha-resumo">{modelo.categoria} · versão {modelo.versao}</p>
        {numerarItens(modelo.grupos).reduce((acc, i) => {
          if (!acc.find((g) => g.nome === i.grupo)) acc.push({ nome: i.grupo, itens: [] })
          acc.find((g) => g.nome === i.grupo).itens.push(i)
          return acc
        }, []).map((g) => (
          <div key={g.nome} className="campo">
            <span className="rotulo">{g.nome}</span>
            <ul className="notas-log">{g.itens.map((i) => <li key={i.id}><small>{i.numero}</small>{i.titulo}</li>)}</ul>
          </div>
        ))}
      </Folha>
    )
  }

  const mudarGrupo = (gi, novo) => setDados((d) => ({ ...d, grupos: d.grupos.map((g, n) => (n === gi ? { ...g, ...novo } : g)) }))
  const mudarItem = (gi, ii, titulo) => mudarGrupo(gi, { itens: dados.grupos[gi].itens.map((it, n) => (n === ii ? { ...it, titulo } : it)) })
  const tirarItem = (gi, ii) => mudarGrupo(gi, { itens: dados.grupos[gi].itens.filter((_, n) => n !== ii) })
  const tirarGrupo = (gi) => setDados((d) => ({ ...d, grupos: d.grupos.filter((_, n) => n !== gi) }))
  const proximoGrupo = GRUPOS_FVS.find((g) => !dados.grupos.some((x) => x.nome === g)) ?? ''

  async function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTentou(true)
    if (Object.keys(erros).length) return
    travado.current = true
    const motivo = await onSalvar(dados)
    travado.current = false
    setErro(motivo)
  }

  return (
    <Folha titulo={modelo ? `Editar ${modelo.codigo}` : 'Novo modelo de FVS'} onFechar={onFechar}>
      {modelo && <p className="folha-resumo">Se mudar algo, salvar cria a versão {modelo.versao + 1}. As vistorias já feitas continuam com a versão em que foram feitas.</p>}
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label className="rotulo" htmlFor="mf-nome">Nome</label>
          <input id="mf-nome" className="campo-claro" value={dados.nome} placeholder="ex.: Revestimento Cerâmico"
            aria-invalid={Boolean(tentou && erros.nome)} onChange={(e) => setDados((d) => ({ ...d, nome: e.target.value }))} />
          {tentou && erros.nome && <span className="erro-campo">{erros.nome}</span>}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="mf-categoria">Categoria</label>
          <select id="mf-categoria" className="campo-claro" value={dados.categoria} aria-invalid={Boolean(tentou && erros.categoria)}
            onChange={(e) => setDados((d) => ({ ...d, categoria: e.target.value }))}>
            <option value="">Escolha</option>
            {CATEGORIAS_FVS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {tentou && erros.categoria && <span className="erro-campo">{erros.categoria}</span>}
        </div>
        {dados.grupos.map((g, gi) => (
          <fieldset key={gi} className="medir-linha grupo-modelo">
            <legend>Grupo {gi + 1}</legend>
            <div className="linha-grupo">
              <input className="campo-claro" aria-label={`Nome do grupo ${gi + 1}`} value={g.nome} list="mf-grupos"
                onChange={(e) => mudarGrupo(gi, { nome: e.target.value })} />
              <button type="button" className="btn pequeno" onClick={() => tirarGrupo(gi)} aria-label={`Tirar o grupo ${gi + 1}`}>Tirar grupo</button>
            </div>
            {g.itens.map((it, ii) => (
              <div key={it.id} className="linha-grupo">
                <span className="item-num">{gi + 1}.{ii + 1}</span>
                <input className="campo-claro" aria-label={`Item ${gi + 1}.${ii + 1}`} value={it.titulo} placeholder="O que verificar"
                  onChange={(e) => mudarItem(gi, ii, e.target.value)} />
                <button type="button" className="btn pequeno" onClick={() => tirarItem(gi, ii)} aria-label={`Tirar o item ${gi + 1}.${ii + 1}`}>×</button>
              </div>
            ))}
            <button type="button" className="btn pequeno" onClick={() => mudarGrupo(gi, { itens: [...g.itens, itemNovo()] })}><Icon nome="mais1" />Item</button>
          </fieldset>
        ))}
        <datalist id="mf-grupos">{GRUPOS_FVS.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="acoes">
          <button type="button" className="btn" onClick={() => setDados((d) => ({ ...d, grupos: [...d.grupos, { nome: proximoGrupo, itens: [itemNovo()] }] }))}>
            <Icon nome="mais1" />Grupo
          </button>
        </div>
        {tentou && erros.grupos && <div className="faixa crit" role="alert">{erros.grupos}</div>}
        {erro && <div className="faixa crit" role="alert">{erro}</div>}
        <div className="acoes"><button type="submit" className="btn principal cheio">{modelo ? 'Salvar nova versão' : 'Criar modelo'}</button></div>
      </form>
    </Folha>
  )
}
