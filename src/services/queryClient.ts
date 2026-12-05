import { QueryClient } from '@tanstack/react-query'

/** Cache único dos dados do servidor: toda tela lê e escreve na mesma cópia. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
})
