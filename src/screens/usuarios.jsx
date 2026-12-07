// Usuários — quem entra no sistema e em quais obras. Gestor.
import { listarUsuarios } from '../lib/dados'
import { Cabecalho, Bloco, Etiqueta, Carregando, Erro } from '../components'
import { useCarga } from '../components/useCarga'

export function Usuarios({ avisar }) {
  const { data, erro, carregando } = useCarga(() => listarUsuarios())
  const cabecalho = <Cabecalho titulo="Usuários" />
  if (carregando) return <>{cabecalho}<Carregando /></>
  if (erro) return <>{cabecalho}<Erro texto={erro} /></>
  const pendentes = data.filter((u) => u.role === 'Pendente')
  const ativos = data.filter((u) => u.role !== 'Pendente')
  return (
    <>
      {cabecalho}
      <div className="miolo">
        <Bloco titulo="Aguardando liberação" direita={pendentes.length > 0 && <Etiqueta cor="aten">{pendentes.length}</Etiqueta>}>
          {pendentes.length === 0 ? <div className="bloco-corpo">Nenhuma conta aguardando liberação.</div>
            : pendentes.map((u) => (
              <div key={u.id} className="linha-item">
                <div className="corpo"><div className="titulo">{u.nome}</div><div className="meta"><span>{u.email}</span></div></div>
                <button type="button" className="btn principal pequeno" onClick={() => avisar('Liberar conta entra no próximo módulo')}>Liberar</button>
              </div>
            ))}
        </Bloco>
        <Bloco titulo="Ativos">
          {ativos.map((u) => (
            <div key={u.id} className="linha-item">
              <div className="corpo">
                <div className="titulo">{u.nome}</div>
                <div className="meta"><span>{u.email}</span>{u.role !== 'Gestor' && <span>obras: {u.obras.length ? u.obras.join(', ') : 'nenhuma'}</span>}</div>
              </div>
              <Etiqueta cor={u.role === 'Gestor' ? 'info' : 'neutra'}>{u.role}</Etiqueta>
            </div>
          ))}
        </Bloco>
      </div>
    </>
  )
}
