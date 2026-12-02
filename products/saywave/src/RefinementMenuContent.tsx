import { target } from '@portfolio/demo-engine/react';
import type { FC } from 'react';
import { ArrowLeft, Check } from './lucide.tsx';
import { at, tailwindEase, tween, type Tween } from './motion.ts';
import { refinementModelLabel } from './refinementModel.ts';
import type { Prompt } from './vendor/common/types/prompts.ts';

/**
 * Cursor targets. Scripts aim at these names; keep them stable.
 *  - transform.back
 *  - transform.none: No transform
 *  - transform.<prompt id>, e.g. transform.messaging
 */
export type TransformTarget = 'transform.back' | 'transform.none' | `transform.${string}`;

export type RefinementMenuContentProps = {
  prompts: readonly Pick<Prompt, 'id' | 'name' | 'model'>[];
  selectedPromptId: string | null;
  /** False when opened from the pill's transform chip, which has no "more options" to return to. */
  showBack: boolean;
  /** Hover on a row, by target name: its background fades in and its model shows, over 120 ms. */
  rowHover?: (name: TransformTarget) => Tween;
  /** False hides each row's model, a demo choice: the app shows it on hover. */
  showModels?: boolean;
};

const REST = at(false);

const SelectionRow: FC<{ label: string; selected: boolean; modelLabel?: string; name: TransformTarget; hover: Tween }> = ({ label, selected, modelLabel, name, hover }) => {
  const p = tween(hover, 120, tailwindEase);
  return (
    <span
      className={`group flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-[12px] leading-4 text-text-icon-5 transition-colors duration-[120ms] hover:bg-secondary-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5 ${
        selected ? 'font-medium' : 'font-normal'
      }`}
      style={{ backgroundColor: p > 0 ? `rgb(var(--color-secondary-1) / ${p})` : undefined }}
      {...target(name, 'pointingHand')}
    >
      <span className="flex h-4 w-4 flex-none items-center justify-center">{selected && <Check size={16} strokeWidth={1.75} />}</span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {modelLabel && (
        <span className="flex-none text-[11px] font-normal leading-4 text-text-icon-3 opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100 group-focus-visible:opacity-100" style={{ opacity: p }}>
          {modelLabel}
        </span>
      )}
    </span>
  );
};

/** Saywave's RefinementMenuContent (TranscriptionWindowV2/RefinementMenuContent.tsx), props-only. */
export function RefinementMenuContent({ prompts, selectedPromptId, showBack, rowHover, showModels = true }: RefinementMenuContentProps) {
  const hover = (name: TransformTarget) => rowHover?.(name) ?? REST;
  const back = tween(hover('transform.back'), 120, tailwindEase);
  return (
    <div className="flex h-full w-full flex-col gap-1 p-4">
      <div className="flex h-6 items-center gap-1">
        {showBack && (
          <span
            className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-text-icon-3 transition-colors duration-[120ms] hover:bg-secondary-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5"
            style={{ backgroundColor: back > 0 ? `rgb(var(--color-secondary-1) / ${back})` : undefined }}
            {...target('transform.back', 'pointingHand')}
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
          </span>
        )}
        <h2 className="text-[14px] font-normal leading-5 text-text-icon-5">Transform</h2>
      </div>
      <div className="overlay-scrollbar min-h-0 flex-1 overflow-y-auto">
        <SelectionRow label="No transform" selected={selectedPromptId === null} name="transform.none" hover={hover('transform.none')} />
        {prompts.map(prompt => (
          <SelectionRow
            key={prompt.id}
            label={prompt.name}
            selected={selectedPromptId === prompt.id}
            modelLabel={showModels ? refinementModelLabel(prompt.model) : undefined}
            name={`transform.${prompt.id}`}
            hover={hover(`transform.${prompt.id}`)}
          />
        ))}
      </div>
    </div>
  );
}
