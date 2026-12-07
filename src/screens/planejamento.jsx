// Planejamento da obra escolhida (Last Planner): EAP → Longo → Médio → Curto prazo.
// As quatro abas leem a MESMA lista (a EAP da obra), carregada uma vez aqui:
// o que muda numa aba aparece nas outras. Sem nenhum preço (o engenheiro vê).
import { useRef, useState } from 'react'
import { listarEap, salvarAtividadeDaEap, arquivarAtividadeDaEap, listarAtividadesDaSemana, listarServicos } from '../lib/dados'
import { montarArvore, paisPossiveis, errosDaAtividade, diasUteis, textoDiasUteis, filhasAtivas, TITULO_MAXIMO } from '../lib/planejamento'
import { dataBR, dataCurta, diaDaSemana, hojeIso, segundaDaSemana } from '../lib/formato'
import { previstoParaHoje, servicoAtrasado } from '../lib/obras'
import { Cabecalho, Abas, Bloco, Etiqueta, Carregando, Vazio, Icon } from '../components'
import { useCarga, juntar } from '../components/useCarga'
import { Folha } from './materiais'

const ABAS = ['EAP', 'Longo prazo', 'Médio prazo', 'Curto prazo']

export function Planejamento({ avisar, params = {} }) {
  const segunda = segundaDaSemana(hojeIso())
  const [aba, setAba] = useState(ABAS.includes(params.aba) ? params.aba : 'EAP')
  const { data, erro, carregando, recarregar } = useCarga(() => juntar({
    eap: listarEap(), servicos: listarServicos(), atividades: listarAtividadesDaSemana(segunda),
  }))
  const abas = <Abas abas={ABAS} atual={aba} onTrocar={setAba} rotulo="Horizonte do planejamento" />

  if (carregando) return <><Cabecalho titulo="Planejamento">{abas}</Cabecalho><Carregando /></>
  if (erro) {
    return (
      <>
        <Cabecalho titulo="Planejamento">{abas}</Cabecalho>
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não foi possível carregar o planejamento. {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }
  return <Horizontes inicial={data} aba={aba} abas={abas} avisar={avisar} />
}

function Horizontes({ inicial, aba, abas, avisar }) {
  const [eap, setEap] = useState(inicial.eap)
  // { tipo: 'nova', paiId? } | { tipo: 'editar', item } | { tipo: 'acoes', item }
  const [folha, setFolha] = useState(null)
  const fechar = () => setFolha(null)

  async function salvar(dados) {
    const { data, erro } = await salvarAtividadeDaEap(dados)
    if (erro) return erro
    setEap((l) => (l.some((x) => x.id === data.id) ? l.map((x) => (x.id === data.id ? data : x)) : [...l, data]))
    fechar()
    avisar(dados.id ? 'Atividade salva.' : 'Atividade criada.')
    return null
  }

  async function arquivar(item, arquivada) {
    const { data, erro } = await arquivarAtividadeDaEap(item.id, arquivada)
    if (erro) return erro
    setEap((l) => l.map((x) => (x.id === data.id ? data : x)))
    fechar()
    avisar(arquivada ? 'Atividade arquivada.' : 'Atividade de volta à EAP.')
    return null
  }

  const novaAtividade = aba === 'EAP' && eap.length > 0 && (
    <button type="button" className="acao-topo" onClick={() => setFolha({ tipo: 'nova' })}>
      <Icon nome="mais1" />Atividade
    </button>
  )

  return (
    <>
      <Cabecalho titulo="Planejamento" sub="EAP → Longo prazo → Médio prazo → Curto prazo" acao={novaAtividade}>{abas}</Cabecalho>
      <div className="miolo">
        {aba === 'EAP' && <AbaEap eap={eap} onAbrir={(item) => setFolha({ tipo: 'acoes', item })} onNova={() => setFolha({ tipo: 'nova' })} />}
        {aba === 'Longo prazo' && <CronogramaDosServicos servicos={inicial.servicos} />}
        {aba === 'Médio prazo' && (
          <div className="vazio construcao">
            <div className="icone"><Icon nome="ferramenta" /></div>
            <h2>Lookahead: entra na próxima etapa</h2>
            <p>As restrições de 3 a 6 semanas à frente, por semana, lidas desta mesma EAP.</p>
          </div>
        )}
        {aba === 'Curto prazo' && <SemanaAtual atividades={inicial.atividades} />}
      </div>

      {folha?.tipo === 'nova' && (
        <FolhaAtividade titulo={folha.paiId ? 'Nova subatividade' : 'Nova atividade'} eap={eap}
          inicial={{ titulo: '', inicio: hojeIso(), fim: hojeIso(), pai_id: folha.paiId ?? '' }} onSalvar={salvar} onFechar={fechar} />
      )}
      {folha?.tipo === 'editar' && (
        <FolhaAtividade titulo="Editar atividade" eap={eap}
          inicial={{ id: folha.item.id, titulo: folha.item.titulo, inicio: folha.item.inicio, fim: folha.item.fim, pai_id: folha.item.pai_id ?? '' }}
          onSalvar={salvar} onFechar={fechar} />
      )}
      {folha?.tipo === 'acoes' && (
        <FolhaAcoes item={folha.item} eap={eap} onFechar={fechar} onArquivar={arquivar}
          onEditar={() => setFolha({ tipo: 'editar', item: folha.item })}
          onSubatividade={() => setFolha({ tipo: 'nova', paiId: folha.item.id })} />
      )}
    </>
  )
}

// ── Aba EAP ───────────────────────────────────────────────────
function AbaEap({ eap, onAbrir, onNova }) {
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false)
  if (eap.length === 0) {
    return (
      <Vazio icone="semana" titulo="Esta obra ainda não tem EAP"
        texto="A EAP é a lista de tudo o que a obra vai executar, em grupos e subatividades. Comece pelo primeiro grupo, como Demolição.">
        <button type="button" className="btn principal" onClick={onNova}><Icon nome="mais1" />Primeira atividade</button>
      </Vazio>
    )
  }
  const arvore = montarArvore(eap, { mostrarArquivadas })
  const ativas = arvore.filter((x) => !x.arquivada).length
  const arquivadas = eap.filter((x) => x.arquivada).length
  return (
    <>
      {arquivadas > 0 && (
        <label className="marcar-linha">
          <input type="checkbox" checked={mostrarArquivadas} onChange={(e) => setMostrarArquivadas(e.target.checked)} />
          Mostrar arquivadas ({arquivadas})
        </label>
      )}
      <Bloco titulo="Estrutura da obra" direita={<span className="rotulo">{ativas} {ativas === 1 ? 'atividade' : 'atividades'}</span>}>
        {arvore.length === 0 && (
          <div className="bloco-corpo">Todas as atividades estão arquivadas. Marque “Mostrar arquivadas” para trazer alguma de volta.</div>
        )}
        {arvore.map((a) => (
          <button key={a.id} type="button" className={`linha-item eap-linha ${a.temFilhos ? 'grupo' : ''} ${a.arquivada ? 'arquivada' : ''}`}
            style={{ paddingLeft: 14 + a.nivel * 18 }} onClick={() => onAbrir(a)}>
            <span className="eap-codigo">{a.codigo ?? '—'}</span>
            <div className="corpo">
              <div className="titulo">{a.titulo}</div>
              <div className="meta">
                <span>{dataCurta(a.inicio)} a {dataCurta(a.fim)}</span>
                <span>{textoDiasUteis(diasUteis(a.inicio, a.fim))}</span>
                <span>{a.arquivada ? 'Arquivada' : a.situacao}</span>
              </div>
            </div>
            <div className="num-dir">{a.percentual}%</div>
          </button>
        ))}
      </Bloco>
      <p className="nota-rodape">O código (1, 1.1, 1.1.1) é automático e segue a ordem da lista. Dias úteis: segunda a sexta, sem feriados nacionais.</p>
    </>
  )
}

function FolhaAcoes({ item, eap, onFechar, onEditar, onSubatividade, onArquivar }) {
  const [confirmando, setConfirmando] = useState(false)
  const [erro, setErro] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const filhas = filhasAtivas(eap, item.id)
  const nome = `${item.codigo ? `${item.codigo} · ` : ''}${item.titulo}`

  async function mudarArquivo(arquivada) {
    setEnviando(true)
    const e = await onArquivar(item, arquivada)
    setEnviando(false)
    if (e) setErro(`Não foi feito: ${e}`)
  }

  return (
    <Folha titulo={nome} onFechar={onFechar}>
      <p className="folha-resumo">{dataBR(item.inicio)} a {dataBR(item.fim)} · {textoDiasUteis(diasUteis(item.inicio, item.fim))} · {item.percentual}%</p>
      {erro && <div className="faixa crit" role="alert"><span>{erro}</span></div>}
      {confirmando ? (
        <>
          <p className="folha-texto">
            Arquivar <b>{item.titulo}</b>?{filhas === 1 && ' A subatividade de dentro sai junto.'}{filhas > 1 && ` As ${filhas} subatividades de dentro saem junto.`} Ela
            sai da EAP, mas não é apagada: dá para trazer de volta em “Mostrar arquivadas”.
          </p>
          <div className="folha-acoes">
            <button type="button" className="btn escuro cheio" disabled={enviando} onClick={() => mudarArquivo(true)}>{enviando ? 'Arquivando…' : 'Sim, arquivar'}</button>
            <button type="button" className="btn cheio" disabled={enviando} onClick={() => setConfirmando(false)}>Cancelar</button>
          </div>
        </>
      ) : item.arquivadaPelaMae ? (
        <p className="folha-texto">Ela está dentro de uma atividade arquivada. Para trazê-la de volta, desarquive a atividade de cima.</p>
      ) : item.arquivada ? (
        <div className="folha-acoes">
          <button type="button" className="btn principal cheio" disabled={enviando} onClick={() => mudarArquivo(false)}>{enviando ? 'Trazendo de volta…' : 'Desarquivar'}</button>
        </div>
      ) : (
        <div className="folha-acoes">
          <button type="button" className="btn principal cheio" onClick={onEditar}>Editar</button>
          <button type="button" className="btn cheio" onClick={onSubatividade}><Icon nome="mais1" />Subatividade</button>
          <button type="button" className="btn cheio" onClick={() => setConfirmando(true)}>Arquivar</button>
        </div>
      )}
    </Folha>
  )
}

function FolhaAtividade({ titulo, eap, inicial, onSalvar, onFechar }) {
  const [dados, setDados] = useState(inicial)
  const [tocados, setTocados] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState(null)
  const erros = errosDaAtividade(dados)
  const mudar = (campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))
  const tocar = (campo) => setTocados((t) => ({ ...t, [campo]: true }))
  const mostrar = (campo) => tocados[campo] && erros[campo]
  const opcoes = paisPossiveis(eap, inicial.id ?? null)
  const uteis = !erros.inicio && !erros.fim ? diasUteis(dados.inicio, dados.fim) : null

  // A trava é uma ref: o estado só muda depois do clique, e um duplo clique
  // rápido passaria pelos dois e criaria a atividade duas vezes.
  const travado = useRef(false)

  async function enviar(e) {
    e.preventDefault()
    if (travado.current) return
    setTocados({ titulo: true, inicio: true, fim: true })
    if (Object.keys(erros).length > 0) return
    travado.current = true
    setEnviando(true)
    setErroServidor(null)
    const erro = await onSalvar(dados)
    travado.current = false
    setEnviando(false)
    if (erro) setErroServidor(`Não salvou: ${erro}`)
  }

  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {erroServidor && <div className="faixa crit" role="alert"><span>{erroServidor}</span></div>}
        <div className="campo">
          <label className="rotulo" htmlFor="eap-titulo">Atividade</label>
          <input id="eap-titulo" className="campo-claro" autoFocus autoComplete="off" maxLength={TITULO_MAXIMO}
            placeholder="ex.: Reboco das paredes da cozinha" value={dados.titulo} aria-invalid={Boolean(mostrar('titulo'))}
            onChange={(e) => mudar('titulo', e.target.value)} onBlur={() => tocar('titulo')} />
          {mostrar('titulo') && <span className="erro-campo">{erros.titulo}</span>}
        </div>
        <div className="datas-lado">
          <div className="campo">
            <label className="rotulo" htmlFor="eap-inicio">Início</label>
            <input id="eap-inicio" type="date" className="campo-claro" value={dados.inicio} aria-invalid={Boolean(mostrar('inicio'))}
              onChange={(e) => { mudar('inicio', e.target.value); tocar('inicio') }} onBlur={() => tocar('inicio')} />
            {mostrar('inicio') && <span className="erro-campo">{erros.inicio}</span>}
          </div>
          <div className="campo">
            <label className="rotulo" htmlFor="eap-fim">Término</label>
            <input id="eap-fim" type="date" className="campo-claro" value={dados.fim} min={dados.inicio || undefined} aria-invalid={Boolean(mostrar('fim'))}
              onChange={(e) => { mudar('fim', e.target.value); tocar('fim') }} onBlur={() => tocar('fim')} />
            {mostrar('fim') && <span className="erro-campo">{erros.fim}</span>}
          </div>
        </div>
        {uteis !== null && <p className="dica-campo">{textoDiasUteis(uteis)} (segunda a sexta, sem feriados)</p>}
        <div className="campo">
          <label className="rotulo" htmlFor="eap-pai">Fica dentro de</label>
          <select id="eap-pai" className="campo-claro" value={dados.pai_id} onChange={(e) => mudar('pai_id', e.target.value)}>
            <option value="">Nenhuma: é um grupo do primeiro nível</option>
            {opcoes.map((o) => <option key={o.id} value={o.id}>{'  '.repeat(o.nivel)}{o.codigo} · {o.titulo}</option>)}
          </select>
        </div>
        <div className="acoes">
          <button type="submit" className="btn principal cheio" disabled={enviando}>
            {enviando ? 'Salvando…' : inicial.id ? 'Salvar atividade' : 'Criar atividade'}
          </button>
        </div>
      </form>
    </Folha>
  )
}

// ── Abas ainda não refeitas: mostram o que a tela Semana já mostrava ──
// Longo prazo e Curto prazo passam a ler a EAP nas próximas etapas.
function CronogramaDosServicos({ servicos }) {
  const hoje = hojeIso()
  if (servicos.length === 0) {
    return <Vazio icone="semana" titulo="Esta obra ainda não tem cronograma" texto="O gestor cadastra os serviços em Obras → Medição → Serviços da obra. O cronograma em barras da EAP entra na próxima etapa." />
  }
  return (
    <>
      <div className="faixa info"><span>Por enquanto, os serviços do contrato. O cronograma em barras da EAP entra na próxima etapa.</span></div>
      <Bloco titulo="Realizado x previsto para hoje">
        {servicos.map((s) => {
          const previsto = previstoParaHoje(s, hoje)
          const atrasado = servicoAtrasado(s, hoje)
          return (
            <div key={s.id} className="linha-item">
              <div className="corpo">
                <div className="titulo">{s.item} · {s.descricao}</div>
                <div className="meta">
                  <span>{s.quantidade.toLocaleString('pt-BR')} {s.unidade}</span>
                  <span>{dataCurta(s.inicio_previsto)} a {dataCurta(s.fim_previsto)}</span>
                  <span>previsto hoje: {previsto}%</span>
                  {atrasado && <Etiqueta cor="crit">Atrasado</Etiqueta>}
                </div>
                <div className={`barra-avanco ${atrasado ? 'atrasado' : ''}`}><i style={{ width: `${s.percentual_realizado}%` }} /></div>
              </div>
              <div className="num-dir">{s.percentual_realizado}%<small>realizado</small></div>
            </div>
          )
        })}
      </Bloco>
    </>
  )
}

function SemanaAtual({ atividades }) {
  if (atividades.length === 0) {
    return <Vazio icone="semana" titulo="Nenhuma atividade planejada para esta semana" texto="O Kanban da semana, lido da EAP, entra numa próxima etapa." />
  }
  return (
    <>
      <div className="faixa info"><span>Por enquanto, a lista da semana de antes. O Kanban com PPC, lido da EAP, entra numa próxima etapa.</span></div>
      <Bloco titulo={`${atividades.filter((a) => a.situacao === 'Concluída').length} de ${atividades.length} concluídas`}>
        {atividades.map((a) => (
          <div key={a.id} className={`linha-item ${a.situacao === 'Não feita' ? 'critica' : ''}`}>
            <div className="corpo">
              <div className="titulo">{a.descricao}</div>
              <div className="meta">
                <span>{a.dia_previsto ? `${diaDaSemana(a.dia_previsto)} ${dataCurta(a.dia_previsto)}` : 'sem dia'}</span>
                {a.servico_item && <span>serviço {a.servico_item}</span>}
                {a.responsavel && <span>{a.responsavel}</span>}
                {a.motivo && <span>motivo: {a.motivo}</span>}
              </div>
            </div>
            <Etiqueta lista="atividade" valor={a.situacao} />
          </div>
        ))}
      </Bloco>
    </>
  )
}
