// Semana e cronograma da obra escolhida. Sem nenhum preço (o engenheiro vê).
import { useState } from 'react'
import { listarAtividadesDaSemana, listarServicos } from '../lib/dados'
import { dataCurta, diaDaSemana, hojeIso, segundaDaSemana, somarDias } from '../lib/formato'
import { previstoParaHoje, servicoAtrasado } from '../lib/obras'
import { Cabecalho, Abas, Bloco, Etiqueta, Carregando, Erro, Vazio } from '../components'
import { useCarga, juntar } from '../components/useCarga'

export function Semana() {
  const hoje = hojeIso()
  const segunda = segundaDaSemana(hoje)
  const [aba, setAba] = useState('Esta semana')
  const { data, erro, carregando } = useCarga(() => juntar({
    atividades: listarAtividadesDaSemana(segunda),
    servicos: listarServicos(),
  }))

  const cabecalho = (
    <Cabecalho titulo="Semana e cronograma" sub={`Semana de ${dataCurta(segunda)} a ${dataCurta(somarDias(segunda, 6))}`}>
      <Abas abas={['Esta semana', 'Cronograma']} atual={aba} onTrocar={setAba} rotulo="Parte" />
    </Cabecalho>
  )
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>
  const { atividades, servicos } = data

  return (
    <>
      {cabecalho}
      <div className="miolo">
        {aba === 'Esta semana' ? (
          atividades.length === 0
            ? <Vazio icone="semana" titulo="Nenhuma atividade planejada para esta semana" texto="O planejamento da semana entra no módulo Campo." />
            : (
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
            )
        ) : (
          servicos.length === 0
            ? <Vazio icone="semana" titulo="Esta obra ainda não tem cronograma" texto="O gestor cadastra os serviços em Obras → Medição → Serviços da obra." />
            : (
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
            )
        )}
      </div>
    </>
  )
}
