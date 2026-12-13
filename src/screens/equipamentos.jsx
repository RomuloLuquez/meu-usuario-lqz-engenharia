// Equipamentos que estão na obra escolhida.
// O nome da locadora segue o quadro (equipamentos.ver_locadora); valor da locação nenhuma tela mostra.
import { pode } from '../lib/permissoes'
import { useState } from 'react'
import { listarEquipamentos } from '../lib/dados'
import { dataBR, dataCurta } from '../lib/formato'
import { Cabecalho, Abas, Bloco, Etiqueta, Carregando, Erro, Vazio } from '../components'
import { useCarga } from '../components/useCarga'

export function Equipamentos({ perfil }) {
  const veLocadora = pode('equipamentos.ver_locadora', perfil)
  const [filtro, setFiltro] = useState('Na obra')
  const { data, erro, carregando } = useCarga(() => listarEquipamentos({ incluirDevolvidos: true }))
  const cabecalho = (
    <Cabecalho titulo="Equipamentos">
      <Abas abas={['Na obra', 'Devolvidos']} atual={filtro} onTrocar={setFiltro} rotulo="Filtrar" />
    </Cabecalho>
  )
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>

  const lista = data.filter((e) => (filtro === 'Devolvidos') === (e.situacao === 'Devolvido'))
  return (
    <>
      {cabecalho}
      <div className="miolo">
        {lista.length === 0
          ? <Vazio icone="equip" titulo={filtro === 'Na obra' ? 'Nenhum equipamento cadastrado nesta obra' : 'Nenhum equipamento devolvido'} />
          : (
            <Bloco titulo={`${lista.length} equipamento${lista.length > 1 ? 's' : ''}`}>
              {lista.map((e) => (
                <div key={e.id} className={`linha-item ${e.alerta === 'vencida' ? 'critica' : ''}`}>
                  <div className="corpo">
                    <div className="titulo">{e.nome}</div>
                    <div className="meta">
                      <span>{e.origem}</span>
                      {e.codigo && <span>{e.codigo}</span>}
                      {veLocadora && e.locadora_nome && <span>{e.locadora_nome}</span>}
                      {e.data_chegada && <span>na obra desde {dataBR(e.data_chegada)}</span>}
                    </div>
                    <div className="etiquetas">
                      <Etiqueta lista="equipamento" valor={e.situacao} />
                      {e.alerta === 'vencida' && <Etiqueta cor="crit">Devolução venceu {dataCurta(e.devolver_ate)}</Etiqueta>}
                      {e.alerta === 'vencendo' && <Etiqueta cor="aten">Devolver até {dataCurta(e.devolver_ate)}</Etiqueta>}
                    </div>
                    {e.observacao && <div className="meta">{e.observacao}</div>}
                  </div>
                </div>
              ))}
            </Bloco>
          )}
        <p className="nota-rodape">Cadastrar, mover entre obras e mudar a situação entram no módulo Campo.</p>
      </div>
    </>
  )
}
