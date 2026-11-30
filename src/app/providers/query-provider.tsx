import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ApiError } from '@/core/api/api-error'
import { handleMutationError, toErrorMessage } from '@/shared/lib/http/error'

function onQueryError(error: unknown) {
  // Queries should generally render error UI, not spam toasts.
  // Keep minimal logging here; mutations use centralized toasts.
  // eslint-disable-next-line no-console
  console.error('[react-query]', toErrorMessage(error))
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: onQueryError }),
  mutationCache: new MutationCache({ onError: handleMutationError }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      gcTime: 1000 * 60 * 10,
      retry: (failureCount, error: unknown) => {
        if (
          ApiError.isApiError(error) &&
          error.status >= 400 &&
          error.status < 500
        ) {
          return false
        }
        return failureCount < 2
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: { retry: 0 },
  },
})

export { queryClient }

export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}
