import './loading-reveal.css';

/** The class for something that says a load is under way: it fades in after the loadingDelay (loading-reveal.css). */
export const LOADING_REVEAL = 'loading-reveal';

/**
 * Where it is (useLoadingShimmer): 'pending' as the prerendered page ships it,
 * which the CSS shows after the loadingDelay; 'on' once the page's code keeps
 * it; 'leaving' as it fades out.
 */
export type LoadingPhase = 'pending' | 'on' | 'leaving';

/** The attributes loading-reveal.css reads for a phase. */
export const revealPhase = (phase: LoadingPhase) => ({ 'data-pending': phase === 'pending' || undefined, 'data-leaving': phase === 'leaving' || undefined });
