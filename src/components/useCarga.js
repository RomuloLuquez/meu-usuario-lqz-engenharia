// Carrega os dados de uma tela pela camada de dados.
// `carregar` devolve uma promessa de { data, erro } (o formato de dados.js).
// A obra entra na dependência: trocar de obra sempre busca de novo.
import { useEffect, useState } from 'react'
import { useObra } from '../lib/ObraContext'

export function useCarga(carregar) {
  const { obraId } = useObra()
  const [estado, setEstado] = useState({ data: null, erro: null, carregando: true })
  const [vez, setVez] = useState(0)

  useEffect(() => {
    let vivo = true
    carregar().then(({ data, erro }) => {
      if (vivo) setEstado({ data, erro, carregando: false })
    })
    return () => { vivo = false }
  }, [obraId, vez])

  return { ...estado, recarregar: () => setVez((n) => n + 1) }
}

// Junta várias buscas em uma: devolve o primeiro erro, ou os dados em objeto.
export async function juntar(buscas) {
  const nomes = Object.keys(buscas)
  const respostas = await Promise.all(nomes.map((n) => buscas[n]))
  const comErro = respostas.find((r) => r.erro)
  if (comErro) return { data: null, erro: comErro.erro }
  return { data: Object.fromEntries(nomes.map((n, i) => [n, respostas[i].data])), erro: null }
}
