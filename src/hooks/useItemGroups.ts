import { useCallback, useEffect, useState } from 'react';
import { itemGroupsService, ItemGroupRow } from '../services/itemGroupsService';

export const useItemGroups = () => {
  const [rows, setRows] = useState<ItemGroupRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    try {
      setRows(await itemGroupsService.list());
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setSaving(true);
    try {
      await action();
      await reload();
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setSaving(false);
    }
  }, [reload]);

  return {
    rows,
    loading,
    error,
    saving,
    reload,
    group: (target: string, sources: string[]) => run(() => itemGroupsService.group(target, sources)),
    markDistinct: (a: string, b: string) => run(() => itemGroupsService.markDistinct(a, b)),
    rename: (from: string, to: string) => run(() => itemGroupsService.rename(from, to)),
    remove: (id: string) => run(() => itemGroupsService.remove(id)),
    ungroup: (target: string) => run(() => itemGroupsService.ungroup(target)),
  };
};
