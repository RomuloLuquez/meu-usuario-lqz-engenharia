// Qualidade da obra escolhida: Pendências · FVS · Gemba Walk (+ Relatório).
// Gestor e engenheiro de campo; o cliente não vê. Nenhum valor em reais aqui.
// A tela muda na hora (otimista) e desfaz se a camada de dados recusar.
import { useRef, useState } from 'react'
import {
  listarPendencias, criarPendencia, moverPendencia, anotarPendencia, excluirPendencia, listarEmpresasParaPendencia,
} from '../lib/dados'
import {
  pendenciaVencida, contarPendencias, pendentesPorResponsavel, filtrarPendencias, ordenarPendencias,
  responsaveisDasPendencias, errosDaPendencia, proximaSituacaoDaPendencia, rotuloDoPasso, notasDasObservacoes,
  anexarObservacao, PRAZOS_FILTRO,
} from '../lib/qualidade'
import { SITUACOES_PENDENCIA } from '../lib/situacoes'
import { hojeIso, somarDias, dataBR, dataCurta } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Numero, Carregando, Vazio, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'
import { Folha } from './materiais'
import { Fvs } from './qualidade-fvs'
import { Gemba } from './qualidade-gemba'
import { CampoFoto } from './qualidade-foto'

const ABAS = ['Pendências', 'FVS', 'Gemba Walk']
let provisorios = 0 // id do cartão que aparece antes da camada de dados responder

export function Qualidade({ avisar, perfil }) {
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    pendencias: listarPendencias(), empresas: listarEmpresasParaPendencia(),
  }))
  if (carregando) return <><Cabecalho titulo="Qualidade" /><Carregando /></>
  if (erro) {
    return (
      <>
        <Cabecalho titulo="Qualidade" />
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não foi possível carregar a qualidade desta obra. {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }
  return <Modulo inicial={data} avisar={avisar} perfil={perfil} />
}

function Modulo({ inicial, avisar, perfil }) {
  const [aba, setAba] = useState('Pendências')
  const [pendencias, setPendencias] = useState(inicial.pendencias)
  // { tipo: 'nova' } | { tipo: 'pendencia', id }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)
  const trocar = (id, nova) => setPendencias((ps) => ps.map((p) => (p.id === id ? nova : p)))

  async function criar(dados) {
    const empresa = inicial.empresas.find((e) => e.id === dados.empresa_id)
    const provisoria = {
      ...dados, id: `provisorio-${++provisorios}`, numero: '…', situacao: 'Pendente',
      descricao: dados.descricao.trim(), local: dados.local.trim(), responsavel: dados.responsavel.trim(),
      empresa_nome: empresa?.nome ?? null, vistoriado_por: perfil.nome, foto_evidencia_url: null,
      observacoes: anexarObservacao('', dados.observacao, new Date()), salvando: true,
    }
    setPendencias((ps) => [...ps, provisoria])
    fechar()
    const { data: salva, erro } = await criarPendencia(dados, perfil.id)
    if (erro) { setPendencias((ps) => ps.filter((p) => p.id !== provisoria.id)); avisar(`Pendência não salva: ${erro}`); return }
    trocar(provisoria.id, salva)
    avisar(`Pendência #${salva.numero} registrada`)
  }

  // Devolve o erro (a folha mostra) ou null.
  async function mover(p, para, dados = {}) {
    trocar(p.id, { ...p, ...dados, situacao: para, salvando: true, ...(para === 'Resolvido' ? { data_resolucao: hojeIso() } : {}) })
    const { data: salva, erro } = await moverPendencia(p.id, para, dados)
    if (erro) { trocar(p.id, p); return erro }
    trocar(p.id, salva)
    avisar(para === 'Resolvido' ? `Pendência #${p.numero} resolvida` : `Pendência #${p.numero} em andamento`)
    return null
  }

  async function anotar(p, texto) {
    trocar(p.id, { ...p, observacoes: anexarObservacao(p.observacoes, texto, new Date()) })
    const { data: salva, erro } = await anotarPendencia(p.id, texto)
    if (erro) { trocar(p.id, p); return erro }
    trocar(p.id, salva)
    avisar('Observação anotada')
    return null
  }

  async function excluir(p) {
    const { erro } = await excluirPendencia(p.id)
    if (erro) return erro
    setPendencias((ps) => ps.filter((x) => x.id !== p.id))
    fechar()
    avisar(`Pendência #${p.numero} excluída`)
    return null
  }

  const aberta = folha?.tipo === 'pendencia' ? pendencias.find((p) => p.id === folha.id) : null

  return (
    <>
      <Cabecalho titulo="Qualidade" sub="Vistorias, fichas de verificação e desperdícios desta obra"
        acao={aba === 'Pendências' && pendencias.length > 0 ? (
          <button type="button" className="acao-topo so-largo" onClick={() => setFolha({ tipo: 'nova' })}><Icon nome="camera" />Nova pendência</button>
        ) : null}>
        <Abas abas={ABAS} atual={aba} onTrocar={setAba} rotulo="Parte da qualidade" />
      </Cabecalho>
      <div className="miolo">
        {aba === 'Pendências' && (
          <Pendencias pendencias={pendencias} onNova={() => setFolha({ tipo: 'nova' })}
            onAbrir={(p) => setFolha({ tipo: 'pendencia', id: p.id })} />
        )}
        {aba === 'FVS' && <Fvs avisar={avisar} perfil={perfil} />}
        {aba === 'Gemba Walk' && <Gemba avisar={avisar} perfil={perfil} />}
      </div>

      {aba === 'Pendências' && pendencias.length > 0 && (
        <button type="button" className="fab" aria-label="Nova pendência (abre a câmera)" onClick={() => setFolha({ tipo: 'nova' })}>
          <Icon nome="camera" />
        </button>
      )}

      {folha?.tipo === 'nova' && (
        <NovaPendencia empresas={inicial.empresas} responsaveis={responsaveisDasPendencias(pendencias)}
          autor={perfil.nome} onCriar={criar} onFechar={fechar} />
      )}
      {aberta && (
        <FolhaPendencia p={aberta} podeExcluir={perfil.role === 'Gestor'} onFechar={fechar}
          onMover={mover} onAnotar={anotar} onExcluir={excluir} />
      )}
    </>
  )
}

// ── Aba Pendências ───────────────────────────────────────────
const FILTROS_VAZIOS = { situacao: '', responsavel: '', prazo: 'Todos', busca: '' }

function Pendencias({ pendencias, onNova, onAbrir }) {
  const hoje = hojeIso()
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS)
  const mudar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }))

  if (pendencias.length === 0) {
    return (
      <Vazio icone="camera" titulo="Nenhuma pendência nesta obra"
        texto="Na vistoria, fotografe o problema, diga onde fica, quem corrige e até quando. Ele aparece aqui até ser resolvido.">
        <button type="button" className="btn principal" onClick={onNova}><Icon nome="camera" />Registrar a primeira pendência</button>
      </Vazio>
    )
  }

  const conta = contarPendencias(pendencias)
  const porResponsavel = pendentesPorResponsavel(pendencias)
  const lista = ordenarPendencias(filtrarPendencias(pendencias, filtros, hoje), hoje)
  const filtrando = JSON.stringify(filtros) !== JSON.stringify(FILTROS_VAZIOS)

  return (
    <>
      <div className="numeros kpis-borda">
        <Numero rotulo="Total" valor={conta.total} />
        <Numero rotulo="Pendentes" valor={conta.pendentes} cor="crit" onClick={() => mudar('situacao', 'Pendente')} />
        <Numero rotulo="Em andamento" valor={conta.emAndamento} cor="aten" onClick={() => mudar('situacao', 'Em andamento')} />
        <Numero rotulo="Resolvidos" valor={conta.resolvidos} cor="ok" onClick={() => mudar('situacao', 'Resolvido')} />
      </div>

      <Bloco titulo="Pendentes por responsável" direita={<span className="rotulo">toque para filtrar</span>}>
        {porResponsavel.length === 0 ? (
          <div className="bloco-corpo">Nada em aberto. Tudo resolvido.</div>
        ) : (
          <div className="chips-rola">
            {porResponsavel.map((r) => (
              <button key={r.responsavel} type="button" className="chip" aria-pressed={filtros.responsavel === r.responsavel}
                onClick={() => mudar('responsavel', filtros.responsavel === r.responsavel ? '' : r.responsavel)}>
                {r.responsavel}<b>{r.quantidade}</b>
              </button>
            ))}
          </div>
        )}
      </Bloco>

      <div className="filtros-qualidade">
        <input className="campo-claro busca" type="search" aria-label="Buscar por texto ou local" placeholder="Buscar texto, local, nº"
          value={filtros.busca} onChange={(e) => mudar('busca', e.target.value)} />
        <select className="campo-claro" aria-label="Situação" value={filtros.situacao} onChange={(e) => mudar('situacao', e.target.value)}>
          <option value="">Todas as situações</option>
          {SITUACOES_PENDENCIA.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="campo-claro" aria-label="Responsável" value={filtros.responsavel} onChange={(e) => mudar('responsavel', e.target.value)}>
          <option value="">Todos os responsáveis</option>
          {responsaveisDasPendencias(pendencias).map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <div className="segmentos" role="group" aria-label="Prazo">
          {PRAZOS_FILTRO.map((p) => (
            <button key={p} type="button" aria-pressed={filtros.prazo === p} onClick={() => mudar('prazo', p)}>{p}</button>
          ))}
        </div>
      </div>
      {filtrando && (
        <p className="nota-rodape">
          Mostrando {lista.length} de {pendencias.length}.{' '}
          <button type="button" className="link-insumo" onClick={() => setFiltros(FILTROS_VAZIOS)}>Limpar filtros</button>
        </p>
      )}

      {lista.length === 0 ? (
        <div className="vazio"><h2>Nenhuma pendência com esses filtros</h2><p>Mude ou limpe os filtros para ver as outras.</p></div>
      ) : (
        <div className="grade-pendencias">
          {lista.map((p) => <CartaoPendencia key={p.id} p={p} hoje={hoje} onAbrir={onAbrir} />)}
        </div>
      )}
    </>
  )
}

function CartaoPendencia({ p, hoje, onAbrir }) {
  const vencida = pendenciaVencida(p, hoje)
  const resolvida = p.situacao === 'Resolvido'
  return (
    <button type="button" className={`pendencia ${resolvida ? 'resolvida' : ''} ${vencida ? 'vencida' : ''}`}
      disabled={p.salvando} onClick={() => onAbrir(p)}>
      <div className="pendencia-topo">
        <span className="pendencia-num">#{p.numero}</span>
        {p.salvando ? <Etiqueta cor="neutra">Salvando…</Etiqueta> : <Etiqueta lista="pendencia" valor={p.situacao} />}
      </div>
      <div className="pendencia-foto">
        {p.foto_url ? <img src={p.foto_url} alt="" loading="lazy" /> : <span className="sem-foto"><Icon nome="camera" />Sem foto</span>}
        {vencida && <span className="selo-vencido">VENCIDO</span>}
      </div>
      <div className="pendencia-desc">{p.descricao}</div>
      <div className="pendencia-meta">
        <span>{p.local}{p.pavimento ? ` · ${p.pavimento}` : ''}</span>
        <span>{p.responsavel}</span>
        <span className={vencida ? 'vencido' : ''}>{resolvida ? `resolvida em ${dataCurta(p.data_resolucao)}` : `prazo ${dataCurta(p.prazo)}`}</span>
      </div>
    </button>
  )
}

function NovaPendencia({ empresas, responsaveis, autor, onCriar, onFechar }) {
  const hoje = hojeIso()
  const [dados, setDados] = useState({
    foto_url: null, descricao: '', local: '', pavimento: '', empresa_id: '', responsavel: '',
    data_vistoria: hoje, prazo: somarDias(hoje, 7), observacao: '',
  })
  const [tocados, setTocados] = useState({})
  const erros = errosDaPendencia(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]

  // Trava em ref: um duplo clique rápido passaria antes de a folha fechar e criaria duas.
  const travado = useRef(false)

  function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ descricao: true, local: true, responsavel: true, prazo: true, data_vistoria: true })
    if (Object.keys(erros).length > 0) return
    travado.current = true
    onCriar(dados)
  }

  const texto = (campo, rotulo, extra = {}) => (
    <div className="campo">
      <label className="rotulo" htmlFor={`pq-${campo}`}>{rotulo}</label>
      <input id={`pq-${campo}`} className="campo-claro" value={dados[campo]} aria-invalid={Boolean(mostrar(campo))}
        onChange={(e) => mudar(campo, e.target.value)} onBlur={() => tocar(campo)} {...extra} />
      {mostrar(campo) && <span className="erro-campo">{erros[campo]}</span>}
    </div>
  )

  return (
    <Folha titulo="Nova pendência" onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        <CampoFoto id="pq-foto" rotulo="Foto do problema" url={dados.foto_url} onMudar={(u) => mudar('foto_url', u)} />
        <div className="campo">
          <label className="rotulo" htmlFor="pq-descricao">O que está errado</label>
          <textarea id="pq-descricao" value={dados.descricao} aria-invalid={Boolean(mostrar('descricao'))} style={{ minHeight: 72 }}
            placeholder="ex.: Rejunte falhado no piso do box" onChange={(e) => mudar('descricao', e.target.value)} onBlur={() => tocar('descricao')} />
          {mostrar('descricao') && <span className="erro-campo">{erros.descricao}</span>}
        </div>
        <div className="datas-lado">
          {texto('local', 'Local', { placeholder: 'ex.: Banheiro social' })}
          {texto('pavimento', 'Pavimento (se houver)', { placeholder: 'ex.: Térreo' })}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="pq-empresa">Empresa que corrige (se houver)</label>
          <select id="pq-empresa" className="campo-claro" value={dados.empresa_id} onChange={(e) => mudar('empresa_id', e.target.value)}>
            <option value="">Equipe própria / ainda não definida</option>
            {empresas.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </div>
        {texto('responsavel', 'Responsável (quem acompanha)', { list: 'pq-responsaveis', autoComplete: 'off', placeholder: 'ex.: Josué Pereira' })}
        <datalist id="pq-responsaveis">{responsaveis.map((r) => <option key={r} value={r} />)}</datalist>
        <div className="datas-lado">
          {texto('data_vistoria', 'Data da vistoria', { type: 'date' })}
          {texto('prazo', 'Prazo para corrigir', { type: 'date' })}
        </div>
        <div className="campo">
          <label className="rotulo" htmlFor="pq-observacao">Observação (se houver)</label>
          <textarea id="pq-observacao" value={dados.observacao} style={{ minHeight: 64 }} onChange={(e) => mudar('observacao', e.target.value)} />
        </div>
        <p className="dica-campo">Vistoriado por: <b>{autor}</b></p>
        <div className="acoes"><button type="submit" className="btn principal cheio">Registrar pendência</button></div>
      </form>
    </Folha>
  )
}

// ── Detalhe: fluxo por botões, observações e exclusão ────────
function FolhaPendencia({ p, podeExcluir, onFechar, onMover, onAnotar, onExcluir }) {
  const hoje = hojeIso()
  const [resolvendo, setResolvendo] = useState(false)
  const [evidencia, setEvidencia] = useState(null)
  const [nota, setNota] = useState('')
  const [erro, setErro] = useState(null)
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const proxima = proximaSituacaoDaPendencia(p.situacao)
  const vencida = pendenciaVencida(p, hoje)

  async function fazer(acao) {
    setEnviando(true)
    const motivo = await acao()
    setEnviando(false)
    setErro(motivo)
    return motivo
  }

  async function avancar() {
    if (proxima === 'Resolvido' && !resolvendo) { setResolvendo(true); setErro(null); return }
    if (proxima === 'Resolvido' && !evidencia) { setErro('Tire a foto da correção para resolver.'); return }
    const motivo = await fazer(() => onMover(p, proxima, proxima === 'Resolvido' ? { foto_evidencia_url: evidencia } : {}))
    if (!motivo) setResolvendo(false)
  }

  async function anotar(e) {
    e.preventDefault()
    if (!nota.trim()) { setErro('Escreva a observação.'); return }
    if (!(await fazer(() => onAnotar(p, nota)))) setNota('')
  }

  const notas = notasDasObservacoes(p.observacoes)

  return (
    <Folha titulo={`Pendência #${p.numero}`} onFechar={onFechar}>
      <div className="etiquetas">
        <Etiqueta lista="pendencia" valor={p.situacao} />
        {vencida && <Etiqueta cor="crit">VENCIDO</Etiqueta>}
      </div>
      <p className="folha-texto"><b>{p.descricao}</b></p>
      {p.foto_url && <img className="foto-previa" src={p.foto_url} alt={`Foto do problema: ${p.descricao}`} />}
      <div className="ficha ficha-folha">
        <div><span className="rotulo">Local</span><b>{p.local}{p.pavimento ? ` · ${p.pavimento}` : ''}</b></div>
        <div><span className="rotulo">Empresa que corrige</span><b>{p.empresa_nome ?? 'Equipe própria'}</b></div>
        <div><span className="rotulo">Responsável</span><b>{p.responsavel}</b></div>
        <div><span className="rotulo">Prazo</span><b className={vencida ? 'vencido' : ''}>{dataBR(p.prazo)}</b></div>
        <div><span className="rotulo">Vistoria</span><b>{dataBR(p.data_vistoria)}{p.vistoriado_por ? ` · ${p.vistoriado_por}` : ''}</b></div>
        {p.data_resolucao && <div><span className="rotulo">Resolvida em</span><b>{dataBR(p.data_resolucao)}</b></div>}
      </div>
      {p.foto_evidencia_url && (
        <div className="campo">
          <span className="rotulo">Foto da correção</span>
          <img className="foto-previa" src={p.foto_evidencia_url} alt="Foto da correção" />
        </div>
      )}

      {resolvendo && (
        <CampoFoto id="pq-evidencia" rotulo="Foto da correção (obrigatória)" url={evidencia}
          onMudar={(u) => { setEvidencia(u); setErro(null) }} />
      )}
      {erro && !confirmando && <div className="faixa crit" role="alert">{erro}</div>}
      {proxima && (
        <div className="folha-acoes">
          <button type="button" className="btn principal cheio" disabled={enviando || p.salvando} onClick={avancar}>
            {enviando ? 'Salvando…' : resolvendo ? 'Confirmar: resolvida' : rotuloDoPasso(proxima)}
          </button>
          {resolvendo && <button type="button" className="btn cheio" disabled={enviando} onClick={() => { setResolvendo(false); setEvidencia(null); setErro(null) }}>Ainda não</button>}
        </div>
      )}

      <form className="campo" onSubmit={anotar} noValidate>
        <label className="rotulo" htmlFor="pq-nota">Adicionar observação</label>
        <textarea id="pq-nota" value={nota} style={{ minHeight: 64 }} placeholder="ex.: Empresa avisada por telefone"
          onChange={(e) => setNota(e.target.value)} />
        <div className="acoes"><button type="submit" className="btn cheio" disabled={enviando}>Anotar com data e hora</button></div>
      </form>
      <div className="campo">
        <span className="rotulo">Histórico de observações</span>
        {notas.length === 0 ? <p className="dica-campo">Nenhuma observação ainda.</p> : (
          <ul className="notas-log">
            {notas.map((n, i) => <li key={i}>{n.quando && <small>{n.quando}</small>}{n.texto}</li>)}
          </ul>
        )}
      </div>

      {podeExcluir && (
        confirmando ? (
          <div className="faixa crit" role="alert">
            <span>Excluir a pendência <b>#{p.numero}</b>? Ela some da lista e não volta. Se foi corrigida, use “Resolver”: assim fica o histórico.</span>
            {erro && <span>{erro}</span>}
            <div className="folha-acoes" style={{ width: '100%' }}>
              <button type="button" className="btn escuro cheio" disabled={enviando} onClick={() => fazer(() => onExcluir(p))}>{enviando ? 'Excluindo…' : 'Sim, excluir'}</button>
              <button type="button" className="btn cheio" disabled={enviando} onClick={() => { setConfirmando(false); setErro(null) }}>Não, manter</button>
            </div>
          </div>
        ) : (
          <div className="folha-acoes"><button type="button" className="btn cheio" onClick={() => { setConfirmando(true); setErro(null) }}>Excluir</button></div>
        )
      )}
    </Folha>
  )
}
