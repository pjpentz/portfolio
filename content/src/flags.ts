// Parts of the site that ship only once they're polished. A room that's off has
// no route, no prerendered page and no object in the After hours room.

export const flags = {
  /** After hours below the footer of the home page and the last project, with the Archive and Photos. */
  afterHours: true,
  /**
   * The Slop machine. On since October 8, 2026 with the three tools that have
   * recordings; Saves and the design generator join once theirs exist.
   */
  slopMachine: true,
};
