import { useId, useState, type ReactNode } from 'react';
import { useDisplaySettings } from '../settings/DisplaySettings.tsx';
import { TYPEFACE_NAMES, TYPEFACES } from '../settings/displaySettings.ts';
import '../behaviors/visually-hidden.css';

/**
 * Typeface, for every place that offers it: the home hero's row and the display rail.
 * It has three values, so a press steps to the next; its description names the
 * current one and the next, and a status message announces the new one. Render
 * `extras` beside the button for the description and the status.
 */
export function useTypeface(): { describedBy: string; onClick: () => void; extras: ReactNode } {
  const settings = useDisplaySettings();
  const [status, setStatus] = useState('');
  const id = useId();
  const current = TYPEFACE_NAMES[settings.typeface];
  const next = TYPEFACE_NAMES[TYPEFACES[(TYPEFACES.indexOf(settings.typeface) + 1) % TYPEFACES.length] ?? 'functional'];
  return {
    describedBy: id,
    onClick: () => {
      settings.cycleTypeface();
      setStatus(`${next} typeface`);
    },
    extras: (
      <>
        <span id={id} hidden>{current}. Next: {next}.</span>
        <span className="visually-hidden" role="status">{status}</span>
      </>
    ),
  };
}
