// Peças reutilizáveis de interface. Nada de regra de negócio aqui.
import { useEffect, useState } from 'react'
import { corDaSituacao } from '../lib/situacoes'
import { rotuloDoPapel } from '../lib/acesso'
import { useObra } from '../lib/ObraContext'

// ── Ícones (traço simples, os mesmos da prévia) ───────────────
const P = {
  painel: <><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></>,
  concilia: <path d="M4 7h12l-3-3M20 17H8l3 3" />,
  obras: <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6" />,
  campo: <path d="M3 18h18M5 18a7 7 0 0 1 14 0M12 5v6M9 8h6" />,
  mais: <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>,
  hoje: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h7M9 16h5" /></>,
  semana: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  equip: <><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></>,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  nuvem: <path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 18z" />,
  chuva: <><path d="M7 14h10a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 14z" /><path d="M9 17l-1 3M13 17l-1 3M17 17l-1 3" /></>,
  forte: <><path d="M7 13h10a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 13z" /><path d="M13 13l-3 5h4l-3 5" /></>,
  camera: <><path d="M4 8h3l2-3h6l2 3h3v12H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  mais1: <path d="M12 5v14M5 12h14" />,
  voltar: <path d="M15 5l-7 7 7 7" />,
  pagamento: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></>,
  nota: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  fornecedor: <><path d="M3 9l2-5h14l2 5" /><path d="M4 9v11h16V9M3 9h18M10 20v-5h4v5" /></>,
  usuarios: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
  perfil: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  comparar: <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />,
  fotos: <><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="8.5" cy="10" r="1.5" /><path d="M21 16l-5-5-8 9" /></>,
  diario: <><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h11" /></>,
  material: <><rect x="8" y="5" width="8" height="5" rx="1" /><rect x="3" y="12" width="8" height="5" rx="1" /><rect x="13" y="12" width="8" height="5" rx="1" /><path d="M3 20h18" /></>,
  ferramenta:<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z" />,
  qualidade: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  sair: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  trocar: <path d="M7 4l-3 3 3 3M4 7h13M17 20l3-3-3-3M20 17H7" />,
  grafico: <path d="M3 3v18h18M7 15l4-5 3 3 6-7" />,
  cadeado: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
}

export function Icon({ nome }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[nome] ?? P.mais}
    </svg>
  )
}

// ── Etiqueta de situação (a cor vem da lista fechada) ─────────
export function Etiqueta({ lista, valor, cor, children }) {
  return <span className={`etiqueta ${cor ?? corDaSituacao(lista, valor)}`}>{children ?? valor}</span>
}

// ── Cabeçalho escuro de cada tela ─────────────────────────────
export function Cabecalho({ titulo, sub, onVoltar, acao, children }) {
  return (
    <header className="cabeca">
      <div className="cabeca-topo">
        {onVoltar
          ? <button type="button" className="voltar" onClick={onVoltar} aria-label="Voltar"><Icon nome="voltar" /></button>
          : <span className="selo" />}
        <div style={{ minWidth: 0 }}>
          <h1>{titulo}</h1>
          {sub && <div className="sub">{sub}</div>}
        </div>
        {acao}
      </div>
      {children}
    </header>
  )
}

export function Abas({ abas, atual, onTrocar, rotulo }) {
  return (
    <div className="abas" role="tablist" aria-label={rotulo}>
      {abas.map((a) => (
        <button key={a} type="button" role="tab" aria-selected={a === atual} onClick={() => onTrocar(a)}>{a}</button>
      ))}
    </div>
  )
}

export function Numero({ rotulo, valor, extra, cor = '', dinheiro, onClick }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} className={`numero ${cor} ${dinheiro ? 'dinheiro' : ''}`} onClick={onClick}>
      <span className="rotulo">{rotulo}</span>
      <span className="valor">{valor}</span>
      {extra && <span className="extra">{extra}</span>}
    </Tag>
  )
}

export function Bloco({ titulo, direita, children }) {
  return (
    <section className="bloco">
      {titulo && (
        <div className="bloco-cab">
          <span className="rotulo">{titulo}</span>
          {direita && <span className="dir">{direita}</span>}
        </div>
      )}
      {children}
    </section>
  )
}

export function Vazio({ icone = 'obras', titulo, texto, children }) {
  return (
    <div className="vazio">
      <div className="icone"><Icon nome={icone} /></div>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
      {children && <div className="acoes">{children}</div>}
    </div>
  )
}

// Tela que ainda vai ser construída num módulo seguinte.
export function EmConstrucao({ titulo, texto, onVoltar }) {
  return (
    <>
      <Cabecalho titulo={titulo} onVoltar={onVoltar} />
      <div className="miolo">
        <div className="vazio construcao">
          <div className="icone"><Icon nome="ferramenta" /></div>
          <h2>Esta tela entra no próximo módulo</h2>
          <p>{texto}</p>
          <p className="nota-rodape">A estrutura e o lugar no menu já estão prontos.</p>
        </div>
      </div>
    </>
  )
}

export function Carregando() {
  return <div className="miolo"><p className="nota-rodape">Carregando…</p></div>
}

export function Erro({ texto }) {
  return <div className="miolo"><div className="faixa crit" role="alert">{texto}</div></div>
}

export function Atalhos({ itens, goto }) {
  return (
    <div className="atalhos">
      {itens.map((i) => (
        <button key={i.tela} type="button" className="atalho" onClick={() => goto(i.tela)}>
          <Icon nome={i.icone} />
          <div><b>{i.rotulo}</b>{i.texto && <span>{i.texto}</span>}</div>
        </button>
      ))}
    </div>
  )
}

// ── Placa da obra (sempre no topo) ────────────────────────────
// Mostra em qual obra você está. Com mais de uma obra, a placa inteira é o
// seletor: um <select> do sistema, invisível, cobre a placa (no celular abre
// a lista nativa). Com uma obra só, é só a placa.
export function SeletorDeObra() {
  const { obras, obra, obraId, trocarObra } = useObra()
  if (!obras || obras.length === 0 || !obra) return null
  const variasObras = obras.length > 1
  return (
    <div className="placa">
      <div className="placa-miolo">
        <span className="placa-codigo" aria-hidden="true">{obra.codigo}</span>
        <div className="placa-texto" aria-hidden={variasObras ? 'true' : undefined}>
          <span className="placa-nome">{obra.nome}</span>
          <span className="placa-detalhe">
            <Etiqueta lista="obra" valor={obra.situacao} />
            <span>{obra.tipo}</span>
          </span>
        </div>
        {variasObras && (
          <>
            <span className="placa-trocar" aria-hidden="true"><Icon nome="trocar" /><span>Trocar obra</span></span>
            <select id="seletor-obra" className="placa-select" aria-label={`Obra: ${obra.codigo}, ${obra.nome}. Trocar de obra`}
              value={obraId ?? ''} onChange={(e) => trocarObra(e.target.value)}>
              {obras.map((o) => (
                <option key={o.id} value={o.id}>{o.codigo}: {o.nome}{o.situacao !== 'Em andamento' ? ` (${o.situacao})` : ''}</option>
              ))}
            </select>
          </>
        )}
      </div>
    </div>
  )
}

// ── Logo da LQZ Engenharia: dois telhados (barra da cor do texto + barra
// amarela) e o nome. Desenhada em SVG para ficar nítida em qualquer tamanho.
// As barras "claras" usam a cor do texto em volta: musgo no fundo branco,
// branco no menu lateral musgo (as cores da logo original).
export function Marca() {
  return (
    <div className="marca" role="img" aria-label="LQZ Engenharia">
      <svg viewBox="0 0 428 318" aria-hidden="true">
        <polygon points="0,63 90,0 90,258 0,318" fill="currentColor" />
        <polygon points="110,0 205,63 205,318 110,258" fill="var(--amarelo)" />
        <polygon points="222,63 315,0 315,258 222,318" fill="currentColor" />
        <polygon points="335,0 428,63 428,318 335,258" fill="var(--amarelo)" />
      </svg>
      <span className="marca-nome" aria-hidden="true"><b>LQZ</b><small>ENGENHARIA</small></span>
    </div>
  )
}

// ── A casca de cada perfil: menu lateral, barra inferior, aviso ─
export function useTelaLarga() {
  const [larga, setLarga] = useState(() => window.innerWidth >= 900)
  useEffect(() => {
    const medir = () => setLarga(window.innerWidth >= 900)
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [])
  return larga
}

export function useAviso() {
  const [texto, setTexto] = useState(null)
  useEffect(() => {
    if (!texto) return
    const t = setTimeout(() => setTexto(null), 2600)
    return () => clearTimeout(t)
  }, [texto])
  return [texto, setTexto]
}

// menuLateral: [{ grupo?, itens: [{ tela, rotulo, icone }] }]
// menuInferior: [{ tela, rotulo, icone }]. `ativos`: as telas do menu que acendem.
export function Casca({ perfil, menuLateral, menuInferior, ativos, goto, onSair, aviso, children }) {
  const larga = useTelaLarga()
  const botao = (i) => (
    <button key={i.tela} type="button" aria-current={ativos.includes(i.tela) ? 'page' : undefined} onClick={() => goto(i.tela)}>
      <Icon nome={i.icone} /><span>{i.rotulo}</span>
    </button>
  )
  return (
    <div className="app" data-desktop={larga ? '1' : undefined}>
      <aside className="menu-lateral" aria-label="Menu principal">
        <Marca />
        <nav>
          {menuLateral.map((g, n) => (
            <div key={g.grupo ?? n} style={{ display: 'contents' }}>
              {g.grupo && <span className="rotulo grupo">{g.grupo}</span>}
              {g.itens.map(botao)}
            </div>
          ))}
        </nav>
        <div className="menu-rodape">
          <span className="rotulo">Conectado como</span>
          <p>{perfil.nome} · {rotuloDoPapel(perfil.role)}</p>
          <button type="button" onClick={onSair}>Sair</button>
        </div>
      </aside>
      <div className="conteudo">
        <div className="topo-marca"><Marca /></div>
        <SeletorDeObra />
        <main>{children}</main>
      </div>
      <nav className="barra" aria-label="Menu principal">{menuInferior.map(botao)}</nav>
      {aviso && <div className="aviso" role="status" aria-live="polite">{aviso}</div>}
    </div>
  )
}
