// A obra escolhida, compartilhada por todas as telas.
// - Carrega as obras que a pessoa pode ver.
// - Abre na última escolhida (guardada no aparelho, por pessoa).
// - Trocar de obra avisa a camada de dados ANTES de as telas recarregarem.
import { createContext, useContext, useEffect, useState } from 'react'
import { definirObraAtual, listarObrasPermitidas } from './dados'
import { chaveObraEscolhida, escolherObraInicial } from './obras'

const ObraContext = createContext(null)

export function ObraProvider({ perfil, children }) {
  const [obras, setObras] = useState(null)
  const [obraId, setObraId] = useState(null)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    listarObrasPermitidas(perfil).then(({ data, erro }) => {
      if (erro) { setErro(erro); return }
      const salvo = localStorage.getItem(chaveObraEscolhida(perfil.id))
      const id = escolherObraInicial(data, salvo)
      definirObraAtual(id)
      setObras(data)
      setObraId(id)
    })
  }, [perfil.id])

  function trocarObra(id) {
    if (id === obraId) return
    definirObraAtual(id)
    localStorage.setItem(chaveObraEscolhida(perfil.id), id)
    setObraId(id)
  }

  // Depois de criar ou editar no cadastro: a lista (e o seletor) mostram a obra sem recarregar o app.
  function guardarObra(nova) {
    setObras((lista) => [...lista.filter((o) => o.id !== nova.id), nova].sort((a, b) => a.nome.localeCompare(b.nome)))
  }

  // Depois de apagar: se era a escolhida, escolhe outra pela regra de sempre.
  function tirarObra(id) {
    const resto = obras.filter((o) => o.id !== id)
    setObras(resto)
    if (id !== obraId) return
    const outra = escolherObraInicial(resto, null)
    definirObraAtual(outra)
    if (outra) localStorage.setItem(chaveObraEscolhida(perfil.id), outra)
    else localStorage.removeItem(chaveObraEscolhida(perfil.id))
    setObraId(outra)
  }

  const obra = obras?.find((o) => o.id === obraId) ?? null
  const valor = { obras, obra, obraId, trocarObra, guardarObra, tirarObra, carregando: obras === null && !erro, erro }
  return <ObraContext.Provider value={valor}>{children}</ObraContext.Provider>
}

export const useObra = () => useContext(ObraContext)
