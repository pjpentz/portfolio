import './metadata-item.css';

export type MetadataItemProps = { label: string; value: string };

/** A muted label over a mono value. Renders a dt/dd pair, so place it inside a <dl>. */
export function MetadataItem({ label, value }: MetadataItemProps) {
  return (
    <div className="metadata-item">
      <dt className="type-label-sm">{label}</dt>
      <dd className="type-mono-md">{value}</dd>
    </div>
  );
}
