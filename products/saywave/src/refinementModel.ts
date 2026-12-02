import { DEFAULT_OPENAI_REFINEMENT_MODEL, OPENAI_REFINEMENT_MODELS } from './vendor/common/constants.ts';

/**
 * The model a transform runs with, as the app names it: its own, or the app's
 * default when it sets none. RefinementMenuContent's helper in the app, kept in
 * a plain module so the sample record can use it too.
 */
export const refinementModelLabel = (modelId: string | undefined): string => {
  const effectiveId = modelId ?? DEFAULT_OPENAI_REFINEMENT_MODEL;
  return OPENAI_REFINEMENT_MODELS.find(model => model.id === effectiveId)?.label ?? effectiveId;
};
