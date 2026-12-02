// Runs inside Figma through the Figma MCP `use_figma` tool (Plugin API), read-only.
// Returns the snapshot that becomes packages/tokens/figma.json. See the
// sync-tokens skill. Plain JavaScript: use_figma takes the file's text as is.
//
// Snapshot format:
//   collections[].variables[].values  one entry per mode, in `modes` order
//   colors   "#rrggbb" or "#rrggbbaa"
//   aliases  "{path/to/variable}"
//   numbers  rounded to 4 decimals

const round = n => Math.round(n * 1e4) / 1e4;
const hex = c => {
  const h = v => Math.round(v * 255).toString(16).padStart(2, '0');
  const a = c.a === undefined || c.a >= 1 ? '' : h(c.a);
  return `#${h(c.r)}${h(c.g)}${h(c.b)}${a}`;
};

const variables = await figma.variables.getLocalVariablesAsync();
const nameById = Object.fromEntries(variables.map(v => [v.id, v.name]));
const byId = Object.fromEntries(variables.map(v => [v.id, v]));

const value = val => {
  if (val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS') return `{${nameById[val.id] ?? val.id}}`;
  if (val && typeof val === 'object' && 'r' in val) return hex(val);
  if (typeof val === 'number') return round(val);
  return val;
};

const collections = (await figma.variables.getLocalVariableCollectionsAsync()).map(c => ({
  name: c.name,
  modes: c.modes.map(m => m.name),
  variables: c.variableIds.map(id => byId[id]).filter(Boolean).map(v => ({
    name: v.name,
    type: v.resolvedType.toLowerCase(),
    code: v.codeSyntax.WEB ?? null,
    description: v.description,
    values: c.modes.map(m => value(v.valuesByMode[m.modeId])),
  })),
}));

const bound = node => Object.fromEntries(Object.entries(node.boundVariables ?? {}).map(([k, a]) => [k, nameById[a.id] ?? a.id]));

const textStyles = (await figma.getLocalTextStylesAsync()).map(s => ({
  name: s.name,
  description: s.description,
  family: s.fontName.family,
  style: s.fontName.style,
  size: round(s.fontSize),
  lineHeight: s.lineHeight.unit === 'AUTO' ? 'auto' : s.lineHeight.unit === 'PERCENT' ? `${round(s.lineHeight.value)}%` : round(s.lineHeight.value),
  tracking: s.letterSpacing.unit === 'PERCENT' ? `${round(s.letterSpacing.value)}%` : round(s.letterSpacing.value),
  bound: bound(s),
}));

const effectStyles = (await figma.getLocalEffectStylesAsync()).map(s => ({
  name: s.name,
  description: s.description,
  effects: s.effects.filter(e => e.visible && (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW')).map(e => ({
    inset: e.type === 'INNER_SHADOW',
    x: round(e.offset.x),
    y: round(e.offset.y),
    blur: round(e.radius),
    spread: round(e.spread ?? 0),
    color: hex(e.color),
    bound: bound(e),
  })),
}));

return JSON.stringify({ file: figma.fileKey ?? null, collections, textStyles, effectStyles });
