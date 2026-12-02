/**
 * What every portfolio component says about itself in its name.meta.ts. The
 * planned manifest generator reads these, so the design system viewer, agents
 * and Storybook share one description.
 */
export type ComponentMeta = {
  /** Exactly the Figma component name. */
  name: string;
  /** The Figma component or component set; null for one designed in code that Figma doesn't have yet. */
  figma: { node: string } | null;
  /** One line: what it is for. */
  purpose: string;
  use: string[];
  avoid: string[];
  /** Shared behaviors from src/behaviors that it opts into. */
  behaviors: string[];
  /** Portfolio components it renders. */
  uses?: string[];
};

export const FIGMA_FILE = 'iipnETDrCJcyuCbHCO3yN9';
export const figmaUrl = (node: string) => `https://www.figma.com/design/${FIGMA_FILE}/My-design-portfolio?node-id=${node.replace(':', '-')}`;
