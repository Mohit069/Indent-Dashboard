import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';

/**
 * No persistence, anywhere.
 *
 * Nothing is written to localStorage, nothing survives a reload, and nothing is
 * held past the session. Every view of a date is a live read of the Google Form
 * sheet — which is what makes a new response, an edited row, or a deleted row show
 * up on the next refresh rather than being masked by a stale copy.
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 0,
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
