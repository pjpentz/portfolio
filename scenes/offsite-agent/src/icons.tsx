// Scene-only icons: Lucide outlines (currentColor) for the records and the
// app's controls, and a macOS-style folder.
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Icon = ({ children }: { children: React.ReactNode }) => <svg className="oa-ic" viewBox="0 0 24 24" aria-hidden="true" {...line}>{children}</svg>;

export const CalendarIcon = () => <Icon><path d="M8 2v4" /><path d="M16 2v4" /><rect width="18" height="18" x="3" y="4" rx="2" /><path d="M3 10h18" /></Icon>;
export const BooksIcon = () => <Icon><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" /></Icon>;
export const BankIcon = () => <Icon><path d="M3 22h18" /><path d="M6 18v-7" /><path d="M10 18v-7" /><path d="M14 18v-7" /><path d="M18 18v-7" /><path d="m12 2 8 5H4z" /></Icon>;
export const PayrollIcon = () => <Icon><rect width="20" height="12" x="2" y="6" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></Icon>;
export const DocumentIcon = () => <Icon><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 13H8" /><path d="M16 17H8" /></Icon>;
export const PlusIcon = () => <Icon><path d="M5 12h14" /><path d="M12 5v14" /></Icon>;
export const CheckIcon = () => <Icon><path d="M20 6 9 17l-5-5" /></Icon>;
export const ArrowUpIcon = () => <Icon><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></Icon>;

/** A folder in the macOS style: a tab and a body in two blues. */
export function FolderGlyph({ small }: { small?: boolean }) {
  return (
    <svg className={small ? 'oa-folder-glyph oa-small' : 'oa-folder-glyph'} viewBox="0 0 64 52" aria-hidden="true">
      <path d="M4 8a4 4 0 0 1 4-4h14l5 5h29a4 4 0 0 1 4 4v3H4z" fill="var(--oa-folder-back)" />
      <rect x="2" y="13" width="60" height="37" rx="4" fill="var(--oa-folder)" />
    </svg>
  );
}
