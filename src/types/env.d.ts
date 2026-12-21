/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PREGNANCY_CLOUD_SPACE_ID?: string
  readonly VITE_PREGNANCY_CLOUD_SPACE_APP_ID?: string
  readonly VITE_PREGNANCY_CLOUD_ACCESS_KEY?: string
  readonly VITE_PREGNANCY_CLOUD_SECRET_KEY?: string
  readonly VITE_PREGNANCY_SUBSCRIBE_TEMPLATE_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
