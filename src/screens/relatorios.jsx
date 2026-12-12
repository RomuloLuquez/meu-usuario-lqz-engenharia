// Relatórios (BI) da obra escolhida. Só o Gestor (tem valor em reais).
// Gráficos feitos à mão (CSS e SVG), sem biblioteca. As contas vêm de
// src/lib/bi.js; esta tela só desenha. Painel sem dado = "Painel bloqueado".
import { useObra } from '../lib/ObraContext'
import { dadosDoBi } from '../lib/dados'
import { painelExecutivo, MODULO_DO_PAINEL } from '../lib/bi'
import { hojeIso, reais, dataBR, dataCurta } from '../lib/formato'
import { Cabecalho, Carregando, Vazio, Icon, Numero } from '../components'
import { useCarga } from '../components/useCarga'

export function Relatorios({ goto }) {
  const { obra } = useObra()
  const { data, erro, carregando, recarregar } = useCarga(() => dadosDoBi())
  const cabecalho = <Cabecalho titulo="Relatórios" sub={`Os números da obra ${obra.codigo} em gráficos`} />

  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) {
    return (
      <>{cabecalho}
        <div className="miolo">
          <div className="faixa crit" role="alert">
            <span>Não deu para carregar os relatórios: {erro}</span>
            <button type="button" className="btn pequeno" onClick={recarregar}>Tentar de novo</button>
          </div>
        </div>
      </>
    )
  }

  const exec = painelExecutivo(data, hojeIso())
  if (Object.values(exec).every((parte) => parte === null)) {
    return (
      <>{cabecalho}
        <div className="miolo">
          <Vazio icone="grafico" titulo="Ainda não há o que mostrar"
            texto="Os relatórios nascem dos lançamentos da obra. Comece pela estrutura no Planejamento ou por um contrato de empreiteiro.">
            <button type="button" className="btn principal" onClick={() => goto('planejamento')}>Abrir o Planejamento</button>
            <button type="button" className="btn" onClick={() => goto('empreiteiros')}>Abrir Empreiteiros</button>
          </Vazio>
        </div>
      </>
    )
  }

  return (
    <>
      {cabecalho}
      <div className="miolo">
        <PainelExecutivo exec={exec} />
      </div>
    </>
  )
}

// ── Painel 1: Executivo ───────────────────────────────────────
function PainelExecutivo({ exec }) {
  const { evolucao, prazo, custo, curvaS, ppc } = exec
  return (
    <section className="bi-painel" aria-labelledby="bi-executivo">
      <div className="bi-titulo">
        <h2 id="bi-executivo">Executivo</h2>
        <span>Como está a saúde da obra hoje</span>
      </div>

      <div className="numeros bi-kpis">
        {evolucao
          ? <Numero rotulo="Evolução" cor={evolucao.atrasada ? 'aten' : 'ok'} valor={`${evolucao.real}%`}
              extra={<><span className={`bi-seta ${evolucao.atrasada ? 'desce' : 'sobe'}`} aria-hidden="true">{evolucao.atrasada ? '▼' : '▲'}</span> planejado {evolucao.previsto}%{evolucao.diferenca !== 0 && ` · ${Math.abs(evolucao.diferenca)} pts ${evolucao.atrasada ? 'atrás' : 'à frente'}`}</>} />
          : <Numero rotulo="Evolução" valor="—" extra={`Libere com o módulo ${MODULO_DO_PAINEL.evolucao}`} />}
        {prazo
          ? <Numero rotulo="Prazo" cor={prazo.vencido ? 'crit' : ''}
              valor={prazo.vencido ? `${Math.abs(prazo.dias)} dias` : `${prazo.dias} dias`}
              extra={prazo.vencido ? `de atraso · término era ${dataBR(prazo.termino)}` : `até o término, ${dataBR(prazo.termino)}`} />
          : <Numero rotulo="Prazo" valor="—" extra="A obra está sem data de término" />}
        {custo
          ? <Numero rotulo="Custo medido" dinheiro valor={reais(custo.medido)}
              extra={custo.percentual === null ? 'Contratos ainda sem valor' : `${custo.percentual}% de ${reais(custo.total)} contratados`} />
          : <Numero rotulo="Custo medido" valor="—" extra={`Libere com o módulo ${MODULO_DO_PAINEL.custo}`} />}
      </div>

      <div className="bi-grade">
        {curvaS ? <CurvaS curva={curvaS} /> : <Bloqueado titulo="Curva S" modulo={MODULO_DO_PAINEL.curvaS} />}
        {ppc ? <DonutPpc ppc={ppc} /> : <Bloqueado titulo="PPC geral" modulo={MODULO_DO_PAINEL.ppc} />}
      </div>
    </section>
  )
}

// Cartão de painel sem dados: nunca quebra, diz o que fazer.
function Bloqueado({ titulo, modulo }) {
  return (
    <div className="bi-cartao bi-bloqueado">
      <h3>{titulo}</h3>
      <div className="bi-cadeado"><Icon nome="cadeado" /></div>
      <b>Painel bloqueado</b>
      <p>Construa o módulo <b>{modulo}</b> para liberar este painel.</p>
    </div>
  )
}

// ── Curva S em SVG: planejado (cinza) x real (musgo, com área) ─
const LARG = 640
const ALT = 240
const M = { esq: 40, dir: 12, topo: 12, base: 30 }

function CurvaS({ curva }) {
  const { semanas, indiceDeHoje } = curva
  const largUtil = LARG - M.esq - M.dir
  const altUtil = ALT - M.topo - M.base
  const passo = semanas.length > 1 ? largUtil / (semanas.length - 1) : 0
  const x = (i) => M.esq + (semanas.length > 1 ? i * passo : largUtil / 2)
  const y = (v) => M.topo + altUtil - (v / 100) * altUtil
  const pontos = (lista) => lista.map((p) => `${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')

  const plan = semanas.map((s, i) => ({ i, v: s.previsto }))
  const real = semanas.map((s, i) => ({ i, v: s.real })).filter((p) => p.v !== null)
  const area = real.length > 0
    ? `M${x(real[0].i)},${y(0)} L${pontos(real).split(' ').join(' L')} L${x(real.at(-1).i)},${y(0)} Z`
    : null
  // Uma data no eixo a cada ~6 rótulos, para não encavalar.
  const cada = Math.max(1, Math.ceil(semanas.length / 6))
  const ultimo = semanas[indiceDeHoje] ?? null

  return (
    <div className="bi-cartao bi-largo">
      <h3>Curva S <span>% acumulado, semana a semana</span></h3>
      <div className="bi-rola">
        <svg className="bi-curva" viewBox={`0 0 ${LARG} ${ALT}`} role="img"
          aria-label={`Curva S: planejado ${semanas.at(-1).previsto}% no fim; real ${ultimo?.real ?? '—'}% nesta semana, planejado ${ultimo?.previsto ?? '—'}%.`}>
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={M.esq} x2={LARG - M.dir} y1={y(v)} y2={y(v)} className="bi-grade-linha" />
              <text x={M.esq - 6} y={y(v) + 4} textAnchor="end" className="bi-eixo">{v}%</text>
            </g>
          ))}
          {semanas.map((s, i) => (i % cada === 0 || i === semanas.length - 1) && (
            <text key={s.inicio} x={x(i)} y={ALT - 8} className="bi-eixo"
              textAnchor={i === 0 ? 'start' : i === semanas.length - 1 ? 'end' : 'middle'}>{dataCurta(s.inicio)}</text>
          ))}
          {indiceDeHoje >= 0 && (
            <g>
              <line x1={x(indiceDeHoje)} x2={x(indiceDeHoje)} y1={M.topo} y2={y(0)} className="bi-hoje" />
              {/* No último ponto, o rótulo vai para a esquerda da linha, para não sair do gráfico. */}
              {indiceDeHoje === semanas.length - 1
                ? <text x={x(indiceDeHoje) - 4} y={M.topo + 10} textAnchor="end" className="bi-eixo">hoje</text>
                : <text x={x(indiceDeHoje) + 4} y={M.topo + 10} className="bi-eixo">hoje</text>}
            </g>
          )}
          {area && <path d={area} className="bi-area-real" />}
          <polyline points={pontos(plan)} className="bi-linha-plan" />
          {real.length > 0 && <polyline points={pontos(real)} className="bi-linha-real" />}
          {real.length > 0 && <circle cx={x(real.at(-1).i)} cy={y(real.at(-1).v)} r="4" className="bi-ponto-real" />}
        </svg>
      </div>
      <div className="bi-legenda">
        <span><i className="bi-cor plan" />Planejado{ultimo && ` · ${ultimo.previsto}% nesta semana`}</span>
        <span><i className="bi-cor real" />Real{ultimo?.real != null && ` · ${ultimo.real}% hoje`}</span>
      </div>
      <p className="bi-nota">Onde as linhas se afastam, a obra está atrasada. A EAP guarda só o % de hoje, então o real das semanas passadas é estimado: cada atividade sobe em linha reta do início até hoje.</p>
    </div>
  )
}

// ── PPC geral: donut com conic-gradient ───────────────────────
function DonutPpc({ ppc }) {
  const p = ppc.percentual ?? 0
  return (
    <div className="bi-cartao">
      <h3>PPC geral <span>planos concluídos</span></h3>
      <div className="bi-donut" style={{ background: `conic-gradient(var(--musgo) 0 ${p}%, var(--tenue) ${p}% 100%)` }}
        role="img" aria-label={`PPC geral ${p}%: ${ppc.concluidas} de ${ppc.total} atividades concluídas.`}>
        <div className="bi-donut-furo"><b>{p}%</b><span>{ppc.concluidas} de {ppc.total}</span></div>
      </div>
      <div className="bi-legenda">
        <span><i className="bi-cor real" />Concluídas · {ppc.concluidas}</span>
        <span><i className="bi-cor tenue" />Não concluídas · {ppc.total - ppc.concluidas}</span>
      </div>
      <p className="bi-nota">Atividades da lista da semana cujo dia previsto já chegou.</p>
    </div>
  )
}
