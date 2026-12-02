import { target } from '@portfolio/demo-engine/react';
import type { ComponentType, FC, ReactNode } from 'react';
import { Settings as SettingsGear } from './lucide.tsx';
import { at, tailwindEase, tween, type Tween } from './motion.ts';
import type { OverlayLayout } from './vendor/common/overlayGeometry.ts';
import { RECORDING_ACTION_COPY } from './vendor/common/recordingActionCopy.ts';
import {
  IconCheck,
  IconCollapseDisplay,
  IconExpandDisplay,
  IconHistoryClock,
  IconPalette,
  IconPencilSparkles,
  IconSquareOutline,
  IconX,
  type OverlayIconProps,
} from './vendor/renderer/components/ui/icons.tsx';

/**
 * Cursor targets, one per row. Scripts aim at these names; keep them stable.
 * menu.layout is Expand display when collapsed and Collapse display when expanded.
 */
export type MoreMenuTarget = 'menu.insert' | 'menu.review' | 'menu.cancel' | 'menu.transform' | 'menu.appearance' | 'menu.layout' | 'menu.history' | 'menu.settings';

export type MoreOptionsMenuProps = {
  layout: OverlayLayout;
  refinementSummary: string;
  transformsAvailable: boolean;
  insertShortcut: string;
  reviewShortcut: string;
  cancelShortcut: string;
  /** Hover on one row, by target name. Rows fade their background in over 120 ms. */
  rowHover?: (name: MoreMenuTarget) => Tween;
};

const IconSettings: FC<OverlayIconProps> = ({ size = 16, className }) => <SettingsGear size={size} className={className} />;

const REST = at(false);

const MenuRow: FC<{
  icon: ComponentType<OverlayIconProps>;
  label: string;
  shortcut?: string;
  trailing?: ReactNode;
  name: MoreMenuTarget;
  hover: Tween;
}> = ({ icon: Icon, label, shortcut, trailing, name, hover }) => {
  const p = tween(hover, 120, tailwindEase);
  return (
    <span
      className="flex h-8 w-full items-center gap-2 rounded-lg p-2 text-left text-[12px] font-normal leading-4 text-text-icon-5 transition-colors duration-[120ms] hover:bg-secondary-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-5"
      style={{ backgroundColor: p > 0 ? `rgb(var(--color-secondary-1) / ${p})` : undefined }}
      {...target(name, 'pointingHand')}
    >
      {/* Size is pinned so imported icon sets match the hand-authored 16px glyphs. */}
      <Icon size={16} className="flex-none text-text-icon-3" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {trailing}
      {shortcut && <span className="flex-none text-right text-[11px] leading-4 text-text-icon-3">{shortcut}</span>}
    </span>
  );
};

const Separator: FC = () => (
  <div className="flex h-2 items-center px-2" aria-hidden="true">
    <div className="h-px w-full bg-border-2" />
  </div>
);

/** Saywave's MoreOptionsMenu (TranscriptionWindowV2/MoreOptionsMenu.tsx), props-only. */
export function MoreOptionsMenu({ layout, refinementSummary, transformsAvailable, insertShortcut, reviewShortcut, cancelShortcut, rowHover }: MoreOptionsMenuProps) {
  const collapsed = layout === 'collapsed';
  const row = (name: MoreMenuTarget) => ({ name, hover: rowHover?.(name) ?? REST });
  return (
    <div className="h-full w-full p-2">
      {/* The expanded pill exposes these as buttons, so the menu only carries them when collapsed. */}
      {collapsed && (
        <>
          <MenuRow icon={IconCheck} label={RECORDING_ACTION_COPY['stop-insert'].label} shortcut={insertShortcut} {...row('menu.insert')} />
          <MenuRow icon={IconSquareOutline} label={RECORDING_ACTION_COPY['stop-review'].label} shortcut={reviewShortcut} {...row('menu.review')} />
          <MenuRow icon={IconX} label={RECORDING_ACTION_COPY.cancel.label} shortcut={cancelShortcut} {...row('menu.cancel')} />
          <Separator />
        </>
      )}
      {(collapsed || !transformsAvailable) && (
        <MenuRow
          icon={IconPencilSparkles}
          label="Transform"
          trailing={
            <span className="w-24 flex-none truncate text-right text-[10px] font-medium leading-4 text-text-icon-3">
              {transformsAvailable ? refinementSummary.replace(/^No refinement\b/, 'No transform') : 'Set up'}
            </span>
          }
          {...row('menu.transform')}
        />
      )}
      {collapsed ? (
        <>
          <MenuRow icon={IconPalette} label="Appearance" {...row('menu.appearance')} />
          <MenuRow icon={IconExpandDisplay} label="Expand display" {...row('menu.layout')} />
          <Separator />
          <MenuRow icon={IconHistoryClock} label="History" {...row('menu.history')} />
          <MenuRow icon={IconSettings} label="Settings" {...row('menu.settings')} />
        </>
      ) : (
        <>
          <MenuRow icon={IconHistoryClock} label="History" {...row('menu.history')} />
          <MenuRow icon={IconSettings} label="Settings" {...row('menu.settings')} />
          <Separator />
          <MenuRow icon={IconPalette} label="Appearance" {...row('menu.appearance')} />
          <MenuRow icon={IconCollapseDisplay} label="Collapse display" {...row('menu.layout')} />
        </>
      )}
    </div>
  );
}
