import { useRadioGroup } from '@portfolio/ui';
import './segments.css';

/** A label, then one bordered button per choice, working as a radio group. The Options and Music pages' controls. */
export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  const radio = useRadioGroup(options.map(([key]) => key), value, onChange);
  return (
    <div className="segments" role="radiogroup" aria-label={label}>
      <span className="segments-label type-label-sm">{label}</span>
      {options.map(([key, name], index) => (
        <button key={key} type="button" className="segment type-label-sm" {...radio(index)}>{name}</button>
      ))}
    </div>
  );
}
