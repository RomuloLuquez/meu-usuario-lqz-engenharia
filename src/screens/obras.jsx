// Obras — o cadastro das obras (Gestor). Cada cartão é uma obra só:
// nenhum lançamento aparece aqui. Tocar numa obra escolhe ela e abre a ficha.
import { pode } from '../lib/permissoes'
import { useState } from 'react'
import { useObra } from '../lib/ObraContext'
import { SITUACOES_OBRA } from '../lib/situacoes'
import { dataBR } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Vazio, Icon } from '../components'

export function Obras({ goto, avisar, perfil }) {
  const { obras, obraId, trocarObra } = useObra()
  const [filtro, setFiltro] = useState('Em andamento')
  const lista = obras.filter((o) => filtro === 'Todas' || o.situacao === filtro)

  function abrir(o) {
    trocarObra(o.id)
    goto('obra', { aba: 'Resumo' })
  }

  return (
    <>
      <Cabecalho titulo="Obras" sub={`${obras.length} cadastrada${obras.length > 1 ? 's' : ''}`}
        acao={pode('obra.criar', perfil) && <button type="button" className="acao-topo" onClick={() => avisar('Cadastro de obra entra no próximo módulo')}><Icon nome="mais1" /> Obra</button>}>
        <Abas abas={[...SITUACOES_OBRA, 'Todas']} atual={filtro} onTrocar={setFiltro} rotulo="Filtrar por situação" />
      </Cabecalho>
      <div className="miolo">
        {obras.length === 0
          ? <Vazio titulo="Nenhuma obra cadastrada" texto="Comece criando a primeira obra." />
          : lista.length === 0
            ? <Vazio titulo={`Nenhuma obra ${filtro.toLowerCase()}`} texto="Troque o filtro acima para ver as outras." />
            : (
              <Bloco titulo="Toque numa obra para abrir">
                {lista.map((o) => (
                  <button key={o.id} type="button" className="linha-item" onClick={() => abrir(o)}
                    style={o.id === obraId ? { boxShadow: 'inset 4px 0 0 var(--musgo)' } : undefined}>
                    <div className="corpo">
                      <div className="titulo">{o.nome}</div>
                      <div className="meta"><span>{o.codigo}</span><span>{o.tipo}</span><span>{o.contratante}</span><span>entrega {dataBR(o.data_prevista_termino)}</span></div>
                      <div className="etiquetas">
                        <Etiqueta lista="obra" valor={o.situacao} />
                        {o.id === obraId && <Etiqueta cor="info">Escolhida</Etiqueta>}
                      </div>
                      <div className="barra-avanco"><i style={{ width: `${o.percentual_avanco}%` }} /></div>
                    </div>
                    <div className="num-dir">{o.percentual_avanco}%<small>avanço</small></div>
                  </button>
                ))}
              </Bloco>
            )}
      </div>
    </>
  )
}
