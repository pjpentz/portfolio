import { forwardRef } from 'react';
import { Bold, Italic, Link, List } from '../lucide.tsx';
import { at, type Tween } from '../motion.ts';
import { IconButton } from './IconButton.tsx';

/** Cursor targets. Scripts aim at these names; keep them stable. */
export type ToolbarTarget = 'toolbar.bold' | 'toolbar.italic' | 'toolbar.link' | 'toolbar.list';

export type SelectionToolbarProps = {
  hover?: (name: ToolbarTarget) => Tween;
  pressed?: (name: ToolbarTarget) => boolean;
};

/**
 * Saywave's SelectionToolbar (components/functional/editor/SelectionToolbar.tsx):
 * the floating Bold, Italic, Link and List popover. Props-only and always open:
 * the scene decides when a selection exists, and ReviewWindow places it with
 * the app's rule (selectionToolbarPlacement.ts). The link input is not drawn;
 * no scene opens it. `fixed` becomes `absolute`, since the Review window is the
 * toolbar's whole viewport here too. It is a data-layer 2 so it takes the cursor
 * from the text under it.
 */
export const SelectionToolbar = forwardRef<HTMLDivElement, SelectionToolbarProps>(function SelectionToolbar({ hover, pressed }, ref) {
  const button = (name: ToolbarTarget) => ({ name, hover: hover?.(name) ?? at(false), pressed: pressed?.(name) ?? false });
  return (
    <div ref={ref} data-layer="2" className="absolute z-50 bg-container-1 border border-border-2 rounded-lg shadow-lg p-1">
      <div className="flex items-center space-x-1">
        <IconButton {...button('toolbar.bold')} className="w-8 h-8 hover:bg-secondary-1">
          <Bold size={16} />
        </IconButton>
        <IconButton {...button('toolbar.italic')} className="w-8 h-8 hover:bg-secondary-1">
          <Italic size={16} />
        </IconButton>
        <IconButton {...button('toolbar.link')} className="w-8 h-8 hover:bg-secondary-1">
          <Link size={16} />
        </IconButton>
        <IconButton {...button('toolbar.list')} className="w-8 h-8 hover:bg-secondary-1">
          <List size={16} />
        </IconButton>
      </div>
    </div>
  );
});
