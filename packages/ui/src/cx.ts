/** Joins class names, skipping falsy ones: cx('button', compact && 'is-compact'). */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ') || undefined;
