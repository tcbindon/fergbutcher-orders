import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Check, Layers, Loader2, Pencil, Undo2, X } from 'lucide-react';
import Modal from '../Modal';
import { ItemGroupRow } from '../../services/itemGroupsService';
import { NameEntry, SimilarSuggestion } from '../../utils/productionList';
import { useItemGroups } from '../../hooks/useItemGroups';

type Groups = ReturnType<typeof useItemGroups>;

const SuggestionCard: React.FC<{ s: SimilarSuggestion; groups: Groups }> = ({ s, groups }) => {
  const [choice, setChoice] = useState<'a' | 'b' | 'custom'>(s.a.display.length >= s.b.display.length ? 'a' : 'b');
  const [custom, setCustom] = useState('');
  const target = choice === 'a' ? s.a.display : choice === 'b' ? s.b.display : custom.trim();
  const sources = (e: NameEntry) => [e.key, ...e.sources];

  const option = (value: 'a' | 'b', label: string) => (
    <label className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${choice === value ? 'border-fergbutcher-green-500 bg-fergbutcher-green-50' : 'border-fergbutcher-gold-200 hover:bg-fergbutcher-gold-50'}`}>
      <input type="radio" className="accent-fergbutcher-green-600" checked={choice === value} onChange={() => setChoice(value)} />
      <span className="font-medium text-fergbutcher-black-900">{label}</span>
    </label>
  );

  return (
    <li className="p-4 rounded-xl border border-fergbutcher-gold-200 bg-white">
      <p className="text-sm text-fergbutcher-green-400 mb-2">Count these as one item, using the name:</p>
      <div className="grid sm:grid-cols-2 gap-2">
        {option('a', s.a.display)}
        {option('b', s.b.display)}
      </div>
      <label className={`mt-2 flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors ${choice === 'custom' ? 'border-fergbutcher-green-500 bg-fergbutcher-green-50' : 'border-fergbutcher-gold-200'}`}>
        <input type="radio" className="accent-fergbutcher-green-600" checked={choice === 'custom'} onChange={() => setChoice('custom')} />
        <input
          type="text"
          value={custom}
          maxLength={200}
          onFocus={() => setChoice('custom')}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Or type a different name"
          className="flex-1 bg-transparent outline-none text-fergbutcher-black-900 placeholder:text-fergbutcher-green-300"
        />
      </label>
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          type="button"
          disabled={groups.saving || !target}
          onClick={() => groups.group(target, [...sources(s.a), ...sources(s.b)])}
          className="inline-flex items-center gap-2 bg-fergbutcher-green-600 text-white px-4 py-2 rounded-lg hover:bg-fergbutcher-green-700 disabled:opacity-50 transition-colors font-medium"
        >
          <Layers className="h-4 w-4" /> Group together
        </button>
        <button
          type="button"
          disabled={groups.saving}
          onClick={() => groups.markDistinct(s.a.key, s.b.key)}
          className="inline-flex items-center gap-2 border border-fergbutcher-gold-300 text-fergbutcher-black-900 px-4 py-2 rounded-lg hover:bg-fergbutcher-gold-50 disabled:opacity-50 transition-colors"
        >
          <ArrowRightLeft className="h-4 w-4" /> These are different
        </button>
      </div>
    </li>
  );
};

const SavedGroup: React.FC<{ target: string; rows: ItemGroupRow[]; groups: Groups }> = ({ target, rows, groups }) => {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(target);

  const save = async () => {
    if (name.trim() && name.trim() !== target && await groups.rename(target, name.trim())) setEditing(false);
  };

  return (
    <li className="p-4 rounded-xl border border-fergbutcher-gold-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {editing ? (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <input
              value={name}
              maxLength={200}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 min-w-0 border border-fergbutcher-gold-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-fergbutcher-green-500"
              autoFocus
            />
            <button type="button" onClick={save} disabled={groups.saving} className="p-2 rounded-lg bg-fergbutcher-green-600 text-white hover:bg-fergbutcher-green-700 disabled:opacity-50" title="Save name">
              <Check className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => { setEditing(false); setName(target); }} className="p-2 rounded-lg text-fergbutcher-green-400 hover:bg-fergbutcher-gold-100" title="Cancel">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <h4 className="text-lg font-semibold text-fergbutcher-black-900">{target}</h4>
        )}
        {!editing && (
          <div className="flex gap-1">
            <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-sm px-2.5 py-1.5 rounded-lg text-fergbutcher-green-600 hover:bg-fergbutcher-green-50">
              <Pencil className="h-3.5 w-3.5" /> Rename
            </button>
            <button type="button" disabled={groups.saving} onClick={() => groups.ungroup(target)} className="inline-flex items-center gap-1 text-sm px-2.5 py-1.5 rounded-lg text-red-700 hover:bg-red-50 disabled:opacity-50">
              <Undo2 className="h-3.5 w-3.5" /> Undo group
            </button>
          </div>
        )}
      </div>
      <ul className="flex flex-wrap gap-2 mt-3">
        {rows.map((r) => (
          <li key={r.id} className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-fergbutcher-gold-100 text-sm text-fergbutcher-black-900">
            {r.source_name}
            <button type="button" disabled={groups.saving} onClick={() => groups.remove(r.id)} className="p-1 rounded-full hover:bg-fergbutcher-gold-200 disabled:opacity-50" title="Take this name out of the group">
              <X className="h-3 w-3" />
            </button>
          </li>
        ))}
      </ul>
    </li>
  );
};

interface Props {
  open: boolean;
  onClose: () => void;
  suggestions: SimilarSuggestion[];
  groups: Groups;
}

const NameGroupsModal: React.FC<Props> = ({ open, onClose, suggestions, groups }) => {
  const [tab, setTab] = useState<'suggestions' | 'saved'>('suggestions');

  const saved = useMemo(() => {
    const map = new Map<string, ItemGroupRow[]>();
    groups.rows.filter((r) => r.kind === 'alias').forEach((r) => {
      map.set(r.target_name, [...(map.get(r.target_name) ?? []), r]);
    });
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [groups.rows]);
  const distinct = groups.rows.filter((r) => r.kind === 'distinct');

  const tabButton = (id: typeof tab, label: string, count: number) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === id ? 'bg-white shadow-sm text-fergbutcher-black-900' : 'text-fergbutcher-green-400 hover:text-fergbutcher-black-900'}`}
    >
      {label} <span className="ml-1 text-xs text-fergbutcher-gold-700">{count}</span>
    </button>
  );

  return (
    <Modal open={open} onClose={onClose} title="Similar item names" subtitle="Groupings only change how the Production List adds up. Orders are never changed." maxWidth="max-w-3xl">
      <div className="flex gap-1 p-1 rounded-xl bg-fergbutcher-gold-100 mb-4">
        {tabButton('suggestions', 'Suggestions', suggestions.length)}
        {tabButton('saved', 'Saved groupings', saved.length + distinct.length)}
      </div>

      {groups.error && (
        <p className="mb-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{groups.error}</p>
      )}
      {groups.saving && (
        <p className="mb-4 flex items-center gap-2 text-sm text-fergbutcher-green-500"><Loader2 className="h-4 w-4 animate-spin" /> Saving...</p>
      )}

      {tab === 'suggestions' && (
        suggestions.length === 0 ? (
          <p className="text-center py-8 text-fergbutcher-green-400">No look-alike names found in upcoming orders.</p>
        ) : (
          <>
            <p className="text-sm text-fergbutcher-green-400 mb-3">Checked against confirmed and prepared orders over the next two months. Only group names that really are the same product.</p>
            <ul className="space-y-3">
              {suggestions.map((s) => <SuggestionCard key={`${s.a.key}||${s.b.key}`} s={s} groups={groups} />)}
            </ul>
          </>
        )
      )}

      {tab === 'saved' && (
        <div className="space-y-6">
          {saved.length === 0 && distinct.length === 0 && (
            <p className="text-center py-8 text-fergbutcher-green-400">No groupings saved yet.</p>
          )}
          {saved.length > 0 && (
            <ul className="space-y-3">
              {saved.map(([target, rows]) => <SavedGroup key={target} target={target} rows={rows} groups={groups} />)}
            </ul>
          )}
          {distinct.length > 0 && (
            <div>
              <h4 className="text-sm uppercase tracking-wide font-medium text-fergbutcher-gold-700 mb-2">Marked as different</h4>
              <ul className="space-y-2">
                {distinct.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 px-4 py-2 rounded-lg border border-fergbutcher-gold-200 text-sm">
                    <span className="text-fergbutcher-black-900">{r.source_name} <span className="text-fergbutcher-green-400">and</span> {r.target_name}</span>
                    <button type="button" disabled={groups.saving} onClick={() => groups.remove(r.id)} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-fergbutcher-green-600 hover:bg-fergbutcher-green-50 disabled:opacity-50">
                      <Undo2 className="h-3.5 w-3.5" /> Undo
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default NameGroupsModal;
