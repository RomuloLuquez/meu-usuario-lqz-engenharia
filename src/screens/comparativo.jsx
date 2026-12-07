// Comparativo das obras — a ÚNICA tela que mostra obras lado a lado (Gestor).
// Uma linha por obra, vinda de uma consulta agregada (comparativoDasObras).
import { useObra } from '../lib/ObraContext'
import { comparativoDasObras } from '../lib/dados'
import { reais } from '../lib/formato'
import { Cabecalho, Bloco, Etiqueta, Carregando, Erro } from '../components'
import { useCarga } from '../components/useCarga'

export function Comparativo({ goto }) {
  const { trocarObra } = useObra()
  const { data, erro, carregando } = useCarga(() => comparativoDasObras())
  const cabecalho = <Cabecalho titulo="Comparativo das obras" sub="Todas as obras lado a lado" />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  function abrir(id) { trocarObra(id); goto('painel') }

  return (
    <>
      {cabecalho}
      <div className="miolo">
        <div className="faixa info">Esta é a única tela que junta as obras. Toque numa linha para abrir o painel daquela obra.</div>
        <Bloco titulo={`${data.length} obras`}>
          <div className="tabela-rola">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Obra</th><th>Situação</th><th className="num">Avanço</th><th>Diário hoje</th>
                  <th className="num">Efetivo</th><th className="num">Pag. sem nota</th><th className="num">Notas sem pag.</th>
                  <th className="num">Locação</th><th className="num">Contrato</th>
                </tr>
              </thead>
              <tbody>
                {data.map((o) => (
                  <tr key={o.id} onClick={() => abrir(o.id)} style={{ cursor: 'pointer' }}>
                    <td>
                      <button type="button" onClick={() => abrir(o.id)} style={{ border: 0, background: 'none', padding: 0, textAlign: 'left', minHeight: 44 }}>
                        <span className="codigo">{o.codigo}</span><br /><span style={{ color: "var(--cinza)" }}>{o.nome}</span>
                      </button>
                    </td>
                    <td><Etiqueta lista="obra" valor={o.situacao} /></td>
                    <td className="num"><b>{o.avanco}%</b></td>
                    <td>{o.diario_hoje ? <Etiqueta cor="ok">Lançado</Etiqueta> : <Etiqueta cor="crit">Falta</Etiqueta>}</td>
                    <td className="num">{o.efetivo_hoje ?? '—'}</td>
                    <td className="num">{o.pagamentos_sem_nota}</td>
                    <td className="num">{o.notas_sem_pagamento}</td>
                    <td className="num">{o.alertas_locacao ? <Etiqueta cor="crit">{o.alertas_locacao}</Etiqueta> : '—'}</td>
                    <td className="num">{reais(o.valor_contrato)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Bloco>
      </div>
    </>
  )
}
