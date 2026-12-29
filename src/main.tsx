import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { Toaster } from 'sonner'
import App from './App'
import { AuthProvider } from './contexts/AuthProvider'
import './index.css'
import './lib/i18n'
import { isSupabaseConfigured } from './lib/supabase'
import { SetupPage } from './pages/SetupPage'

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15_000 } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider><App /></AuthProvider>
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </QueryClientProvider>
    ) : <SetupPage />}
  </StrictMode>,
)
