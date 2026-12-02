import { useId, type CSSProperties, type ReactNode } from 'react';
import { useRadioGroup } from '../behaviors/useRadioGroup.ts';
import { Button } from '../Button/Button.tsx';
import { Icon } from '../Icon/Icon.tsx';
import { SystemIcon } from '../Icon/drawn.tsx';
import { music } from '../music/music.ts';
import { useMusic } from '../music/useMusic.ts';
import { useDisplaySettings } from '../settings/DisplaySettings.tsx';
import { TYPEFACE_NAMES, TYPEFACES, type Theme, type Typeface } from '../settings/displaySettings.ts';
import '../behaviors/pressable.css';
import './display-options.css';

/**
 * Theme, Typeface and Music in the site menu, where there's room to say what each
 * one is. Theme and Typeface are segmented controls, the usual way to pick one of a
 * few short choices on a phone: one track as tall as the site's regular button, each
 * choice an equal share of it, the chosen one raised on a pill that slides to the
 * next. Theme is Light, Dark or System, each with its icon; Typeface names its three,
 * each in its own type. Music is a plain button that says Play or Pause. Each group's
 * label is in the chosen typeface's heading type, so changing it shows in the menu.
 * The home hero and the rail keep their single buttons.
 */
export function DisplayOptions() {
  const settings = useDisplaySettings();
  const { on } = useMusic();
  return (
    <div className="display-options">
      <Choices
        label="Theme"
        value={settings.theme ?? 'system'}
        options={[
          { value: 'light', label: 'Light', art: <Icon name="sun" /> },
          { value: 'dark', label: 'Dark', art: <Icon name="moon" /> },
          { value: 'system', label: 'System', art: <SystemIcon /> },
        ]}
        onChange={value => settings.setTheme(value === 'system' ? null : value as Theme)}
      />
      <Choices
        label="Typeface"
        value={settings.typeface}
        options={TYPEFACES.map(typeface => ({ value: typeface, label: TYPEFACE_NAMES[typeface], typeface }))}
        onChange={value => settings.setTypeface(value as Typeface)}
      />
      <div className="display-options-group">
        <p className="display-options-label type-label-sm">Music</p>
        <Button appearance="outline" size="regular" icon={on ? 'pause' : 'play'} label={on ? 'Pause' : 'Play'} aria-pressed={on} className="display-options-play" onClick={() => music.click(!music.on)} />
      </div>
    </div>
  );
}

type Option = { value: string; label: string; art?: ReactNode; typeface?: Typeface };

/**
 * One setting's choices as a segmented control, a radio group (useRadioGroup): the
 * arrow keys move between them and choose, Home and End jump to the ends, and Tab
 * enters on the chosen one.
 */
function Choices({ label, value, options, onChange }: { label: string; value: string; options: Option[]; onChange: (value: string) => void }) {
  const id = useId();
  const radio = useRadioGroup(options.map(option => option.value), value, onChange);
  const chosen = Math.max(0, options.findIndex(option => option.value === value));
  return (
    <div className="display-options-group">
      <p id={id} className="display-options-label type-label-sm">{label}</p>
      <div className="display-options-row" role="radiogroup" aria-labelledby={id} style={{ '--display-options-chosen': chosen, '--display-options-count': options.length } as CSSProperties}>
        <span className="display-options-pill" aria-hidden="true" />
        {options.map((option, index) => (
          <button key={option.value} type="button" className="display-option pressable" {...radio(index)}>
            {option.art}
            {/* A typeface's name in its own type. */}
            <span className="type-label-sm display-option-name" data-typeface={option.typeface}>{option.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
