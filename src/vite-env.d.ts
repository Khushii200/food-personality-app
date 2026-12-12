/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The final public URL of the deployed quiz (used for the QR code + share links) */
  readonly VITE_PUBLIC_URL?: string;
  /** Submission endpoint override. "" = no backend (static hosting). Unset = /api/submit */
  readonly VITE_SUBMIT_URL?: string;
}
