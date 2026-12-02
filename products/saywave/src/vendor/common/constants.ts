/**
 * Constants for secure storage keys
 * Used to store API keys in the system keychain
 */
export const API_KEY_NAMES = {
  openai: 'apiKey_openai'
} as const

/**
 * Type for API key names
 * Used for type-safe access to API key storage
 */
export type ApiKeyName = (typeof API_KEY_NAMES)[keyof typeof API_KEY_NAMES]

/**
 * Error codes for API key operations
 */
export enum ApiKeyErrorCode {
  KEY_NOT_FOUND = 'KEY_NOT_FOUND',
  KEY_INVALID = 'KEY_INVALID',
  STORAGE_ERROR = 'STORAGE_ERROR'
}

/**
 * OpenAI models intentionally exposed by Saywave for transcript refinement.
 * Keep this list small so the UI reflects product roles instead of the full API catalog.
 */
export const OPENAI_REFINEMENT_MODELS = [
  {
    id: 'gpt-5.6-luna',
    label: 'GPT-5.6 Luna'
  },
  {
    id: 'gpt-5.6-terra',
    label: 'GPT-5.6 Terra'
  },
  {
    id: 'gpt-5.6-sol',
    label: 'GPT-5.6 Sol'
  }
] as const

export const DEFAULT_OPENAI_REFINEMENT_MODEL = OPENAI_REFINEMENT_MODELS[0].id

/** Recommended OpenAI model for completed audio-file transcription. */
export const OPENAI_TRANSCRIPTION_MODEL = 'gpt-transcribe' as const

export function isOpenAiTranscriptionModel(modelId: string): boolean {
  return modelId === OPENAI_TRANSCRIPTION_MODEL
}
