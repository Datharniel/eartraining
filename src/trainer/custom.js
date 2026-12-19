// Custom practice sets: the learner picks the items. Stored per exercise in localStorage.
const KEY = 'earmap.custom.v1';

function all() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

export function customConfig(ex) {
  const c = all()[ex.id] || {};
  const opt = ex.custom.options;
  return {
    items: c.items?.length ? c.items.filter((i) => ex.custom.items.includes(i)) : [...ex.custom.defaults],
    option: c.option ?? opt?.default,
  };
}

export function saveCustom(ex, cfg) {
  const a = all();
  a[ex.id] = cfg;
  try {
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* ignore */
  }
}

/** The exercise with an extra "Custom" level appended at index levels.length. */
export function withCustomLevel(ex) {
  if (!ex.custom) return ex;
  const cfg = customConfig(ex);
  const base = ex.levels[ex.levels.length - 1];
  const level = { ...base, ...(ex.custom.levelDefaults || {}), name: 'Custom', desc: 'Your own selection', items: cfg.items, custom: true };
  if (ex.custom.options) level[ex.custom.options.key] = cfg.option;
  return Object.assign(Object.create(Object.getPrototypeOf(ex)), ex, { levels: [...ex.levels, level] });
}
