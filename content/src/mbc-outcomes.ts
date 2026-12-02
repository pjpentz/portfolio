/**
 * MBC's results, as Patrick confirmed them on October 7, 2026, for the outcomes
 * highlight. Nothing more exact than these: no clinician counts, no
 * SimplePractice numbers and no industry benchmark.
 */
export const mbcOutcomes = {
  /** Clinicians scheduling recurring measures with at least one client: four times the launch goal. */
  adoption: { value: '4×', label: 'the adoption goal', multiple: 4 },
  /** Patrick approved "clients" to clarify reach on October 30, 2026. */
  reach: { value: 'Millions', label: 'of clients' },
  /**
   * 87.2% extremely to moderately satisfied in the in-product survey a month after
   * launch (158 responses). Patrick asked on October 8 not to say "extremely", so
   * both texts say "satisfied" and name the survey. Screen readers hear `spoken`.
   */
  satisfaction: { value: '87%', label: 'satisfied in a survey a month after launch', spoken: 'of clinicians surveyed a month after launch said they were satisfied' },
  /**
   * A clinician's post in SimplePractice's Facebook community after launch, from
   * Patrick's 2024 portfolio (Figma jYnIIcVA2hqXJAOPrw5311, node 3635:59509). The
   * name is blurred there, so it stays out.
   */
  quote: {
    text: 'The interface is also very intuitive and visually appealing. I love it. Makes my job much easier.',
    source: 'A clinician in SimplePractice’s Facebook community',
  },
} as const;
