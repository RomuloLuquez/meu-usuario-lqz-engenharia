import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// O app de teste só roda no próprio computador: nada de server.host aqui.
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Bibliotecas em pacotes separados: o navegador guarda e não baixa de novo a cada publicação.
        codeSplitting: {
          groups: [
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
})
