import { Order, OrderItem } from '../types';
import { ItemGroupRow } from '../services/itemGroupsService';

export const normaliseName = (s: string): string => s.trim().toLowerCase().replace(/\s+/g, ' ');
const tidy = (s: string): string => s.trim().replace(/\s+/g, ' ');

const INCLUDED_STATUSES = new Set(['confirmed', 'prepared']);

export interface ProductionLine {
  key: string;
  groupKey: string;
  name: string;
  unit: string;
  toMake: number;
  prepared: number;
  total: number;
  orderCount: number;
  sourceNames: string[];
  notes: string[];
}

export interface ProductionDay {
  date: string;
  orderCount: number;
  lines: ProductionLine[];
}

export interface ProductionWarning {
  orderId: string;
  date: string | null;
  customerName: string;
  reason: string;
}

export interface NameEntry {
  key: string;
  display: string;
  sources: string[];
}

export interface SimilarSuggestion {
  a: NameEntry;
  b: NameEntry;
}

interface Resolver {
  resolve: (rawName: string) => { groupKey: string; display: string | null };
}

export const buildResolver = (rows: ItemGroupRow[]): Resolver => {
  const aliases = new Map<string, string>();
  rows.forEach((r) => { if (r.kind === 'alias') aliases.set(r.source_name, r.target_name); });

  return {
    resolve(rawName) {
      let key = normaliseName(rawName);
      let display: string | null = null;
      const seen = new Set<string>();
      while (aliases.has(key) && !seen.has(key)) {
        seen.add(key);
        display = aliases.get(key)!;
        key = normaliseName(display);
      }
      return { groupKey: key, display };
    },
  };
};

const mostCommon = (counts: Map<string, number>): string => {
  let best = '';
  let bestCount = -1;
  counts.forEach((count, value) => {
    if (count > bestCount || (count === bestCount && value < best)) {
      best = value;
      bestCount = count;
    }
  });
  return best;
};

const bump = (map: Map<string, number>, value: string) => map.set(value, (map.get(value) ?? 0) + 1);

interface LineAccumulator {
  groupKey: string;
  display: string | null;
  unitSpellings: Map<string, number>;
  toMake: number;
  prepared: number;
  orders: Set<string>;
  sources: Map<string, number>;
  notes: Set<string>;
}

export interface ProductionResult {
  days: ProductionDay[];
  warnings: ProductionWarning[];
  names: NameEntry[];
}

export const buildProduction = (
  orders: Order[],
  dates: string[],
  rows: ItemGroupRow[],
  customerName: (customerId: string) => string,
): ProductionResult => {
  const resolver = buildResolver(rows);
  const dateSet = new Set(dates);
  const perDay = new Map<string, Map<string, LineAccumulator>>();
  const dayOrders = new Map<string, Set<string>>();
  const warnings: ProductionWarning[] = [];
  const nameIndex = new Map<string, { display: string | null; spellings: Map<string, number>; sources: Set<string> }>();

  dates.forEach((d) => { perDay.set(d, new Map()); dayOrders.set(d, new Set()); });

  for (const order of orders) {
    if (!INCLUDED_STATUSES.has(order.status)) continue;
    const warn = (reason: string) =>
      warnings.push({ orderId: order.id, date: order.collectionDate, customerName: customerName(order.customerId), reason });

    if (!order.collectionDate) {
      warn('No collection date, so it is not on any day');
      continue;
    }
    if (!dateSet.has(order.collectionDate)) continue;

    const items = ((order.items ?? []) as OrderItem[]).filter((i) => tidy(i.description ?? '').length > 0);
    if (items.length === 0) {
      warn('Order has no items');
      continue;
    }

    const day = perDay.get(order.collectionDate)!;
    const note = tidy(order.additionalNotes ?? '');

    for (const item of items) {
      const qty = Number(item.quantity);
      const original = tidy(item.description);
      if (!Number.isFinite(qty) || qty <= 0) {
        warn(`"${original}" has a quantity of zero`);
        continue;
      }
      const { groupKey, display } = resolver.resolve(original);
      const unit = tidy(item.unit ?? '');
      const key = `${groupKey}|${normaliseName(unit)}`;

      let line = day.get(key);
      if (!line) {
        line = {
          groupKey, display, unitSpellings: new Map(),
          toMake: 0, prepared: 0, orders: new Set(), sources: new Map(), notes: new Set(),
        };
        day.set(key, line);
      }
      bump(line.unitSpellings, unit);
      bump(line.sources, original);
      if (order.status === 'prepared') line.prepared += qty;
      else line.toMake += qty;
      line.orders.add(order.id);
      dayOrders.get(order.collectionDate)!.add(order.id);
      if (note) line.notes.add(note);

      let entry = nameIndex.get(groupKey);
      if (!entry) {
        entry = { display, spellings: new Map(), sources: new Set() };
        nameIndex.set(groupKey, entry);
      }
      bump(entry.spellings, original);
      entry.sources.add(normaliseName(original));
    }
  }

  const round = (n: number) => Math.round(n * 1000) / 1000;

  const days: ProductionDay[] = dates.map((date) => {
    const lines: ProductionLine[] = [...perDay.get(date)!.entries()].map(([key, l]) => {
      const sourceSpellings = new Map<string, string>();
      l.sources.forEach((_, s) => { if (!sourceSpellings.has(normaliseName(s))) sourceSpellings.set(normaliseName(s), s); });
      return {
        key,
        groupKey: l.groupKey,
        name: l.display ?? mostCommon(nameIndex.get(l.groupKey)!.spellings),
        unit: mostCommon(l.unitSpellings),
        toMake: round(l.toMake),
        prepared: round(l.prepared),
        total: round(l.toMake + l.prepared),
        orderCount: l.orders.size,
        sourceNames: [...sourceSpellings.values()].sort((a, b) => a.localeCompare(b)),
        notes: [...l.notes],
      };
    });
    lines.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.unit.localeCompare(b.unit));
    return { date, orderCount: dayOrders.get(date)!.size, lines };
  });

  const names: NameEntry[] = [...nameIndex.entries()].map(([key, e]) => ({
    key,
    display: e.display ?? mostCommon(e.spellings),
    sources: [...e.sources],
  }));

  warnings.sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  return { days, warnings, names };
};

const tokens = (s: string) => new Set(s.split(/[^a-z0-9]+/).filter(Boolean).map((t) => t.replace(/s$/, '')));

const levenshtein = (a: string, b: string): number => {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = temp;
    }
  }
  return prev[b.length];
};

const similarity = (a: string, b: string): number => {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  ta.forEach((t) => { if (tb.has(t)) shared++; });
  const jaccard = shared / (ta.size + tb.size - shared);
  const subset = shared === Math.min(ta.size, tb.size) ? 0.75 : 0;
  const longest = Math.max(a.length, b.length);
  const typo = longest >= 5 && levenshtein(a, b) <= 2 ? 0.9 : 0;
  return Math.max(jaccard, subset, typo);
};

export const pairKey = (a: string, b: string) => [a, b].sort().join('||');

export const findSimilarNames = (names: NameEntry[], rows: ItemGroupRow[], limit = 30): SimilarSuggestion[] => {
  const distinct = new Set(rows.filter((r) => r.kind === 'distinct').map((r) => pairKey(r.source_name, r.target_name)));
  const scored: { s: SimilarSuggestion; score: number }[] = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      const a = names[i];
      const b = names[j];
      if (distinct.has(pairKey(a.key, b.key))) continue;
      const score = similarity(a.key, b.key);
      if (score >= 0.5) scored.push({ s: { a, b }, score });
    }
  }
  scored.sort((x, y) => y.score - x.score || x.s.a.display.localeCompare(y.s.a.display));
  return scored.slice(0, limit).map((x) => x.s);
};

export const datesBetween = (start: string, end: string): string[] => {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  const last = new Date(Date.UTC(ey, em - 1, ed));
  const out: string[] = [];
  while (cur <= last && out.length < 62) {
    out.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
};

export const formatQty = (n: number): string =>
  Number.isInteger(n) ? String(n) : n.toLocaleString('en-NZ', { maximumFractionDigits: 3 });
