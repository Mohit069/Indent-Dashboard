/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The Apps Script Web App /exec URL. See web/.env.example. */
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
