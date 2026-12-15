import React, { useMemo, useState } from 'react';
import { AlertTriangle, CalendarRange, ChefHat, Layers, Loader2, Printer, RefreshCw } from 'lucide-react';
import { useAppData } from '../context/AppDataContext';
import { useItemGroups } from '../hooks/useItemGroups';
import { addDaysLocal, todayLocal } from '../utils/dateUtils';
import { buildProduction, datesBetween, findSimilarNames, normaliseName } from '../utils/productionList';
import ProductionDaySection from './production/ProductionDaySection';
import NameGroupsModal from './production/NameGroupsModal';
import ProductionPrint from './production/ProductionPrint';
import { formatShortDate } from './production/productionDates';

const presets = [
  { label: 'Next 3 days', from: 0, to: 2 },
  { label: 'Today', from: 0, to: 0 },
  { label: 'Tomorrow', from: 1, to: 1 },
  { label: 'Next 7 days', from: 0, to: 6 },
];

const Production: React.FC = () => {
  const { orders, customers, ordersLoading, lastRefresh, refreshError, refreshData } = useAppData();
  const groups = useItemGroups();
  const [start, setStart] = useState(() => todayLocal());
  const [end, setEnd] = useState(() => addDaysLocal(2));
  const [refreshing, setRefreshing] = useState(false);
  const [showGroups, setShowGroups] = useState(false);
  const [showPrint, setShowPrint] = useState(false);

  const customerName = useMemo(() => {
    const byId = new Map(customers.map((c) => [c.id, `${c.firstName} ${c.lastName}`.trim()]));
    return (id: string) => byId.get(id) || 'Unknown customer';
  }, [customers]);

  const [from, to] = start <= end ? [start, end] : [end, start];
  const dates = useMemo(() => datesBetween(from, to), [from, to]);

  const result = useMemo(
    () => buildProduction(orders, dates, groups.rows, customerName),
    [orders, dates, groups.rows, customerName],
  );

  const suggestions = useMemo(() => {
    const upcoming = datesBetween(todayLocal(), addDaysLocal(61));
    const { names } = buildProduction(orders, upcoming, groups.rows, customerName);
    return findSimilarNames(names, groups.rows);
  }, [orders, groups.rows, customerName]);

  const groupedKeys = useMemo(
    () => new Set(groups.rows.filter((r) => r.kind === 'alias').map((r) => normaliseName(r.target_name))),
    [groups.rows],
  );

  const rangeLabel = from === to ? formatShortDate(from) : `${formatShortDate(from)} to ${formatShortDate(dates[dates.length - 1])}`;
  const activePreset = presets.find((p) => addDaysLocal(p.from) === from && addDaysLocal(p.to) === to);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshData(), groups.reload()]);
    setRefreshing(false);
  };

  const applyPreset = (p: typeof presets[number]) => {
    setStart(addDaysLocal(p.from));
    setEnd(addDaysLocal(p.to));
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-fergbutcher-black-900 flex items-center gap-3">
            <ChefHat className="h-8 w-8 text-fergbutcher-green-600" />
            Production List
          </h1>
          <p className="text-fergbutcher-green-400 mt-1">
            Totals from confirmed and prepared orders. Read-only, so orders are never changed here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGroups(true)}
            className="relative inline-flex items-center gap-2 bg-white border border-fergbutcher-gold-300 text-fergbutcher-black-900 px-4 py-2.5 rounded-lg hover:bg-fergbutcher-gold-50 transition-colors font-medium"
          >
            <Layers className="h-4 w-4" />
            Similar names
            {suggestions.length > 0 && (
              <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-fergbutcher-gold-400 text-fergbutcher-black-900 text-xs font-bold inline-flex items-center justify-center">
                {suggestions.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowPrint(true)}
            className="inline-flex items-center gap-2 bg-fergbutcher-green-600 text-white px-4 py-2.5 rounded-lg hover:bg-fergbutcher-green-700 transition-colors font-medium"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-fergbutcher-gold-200 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${activePreset === p ? 'bg-fergbutcher-green-600 text-white' : 'bg-fergbutcher-gold-100 text-fergbutcher-black-900 hover:bg-fergbutcher-gold-200'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-fergbutcher-green-500">
            <span className="block mb-1 font-medium">From</span>
            <input type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} className="border border-fergbutcher-gold-300 rounded-lg px-3 py-2 text-fergbutcher-black-900 focus:outline-none focus:ring-2 focus:ring-fergbutcher-green-500" />
          </label>
          <label className="text-sm text-fergbutcher-green-500">
            <span className="block mb-1 font-medium">To</span>
            <input type="date" value={end} onChange={(e) => e.target.value && setEnd(e.target.value)} className="border border-fergbutcher-gold-300 rounded-lg px-3 py-2 text-fergbutcher-black-900 focus:outline-none focus:ring-2 focus:ring-fergbutcher-green-500" />
          </label>
          <p className="flex items-center gap-1.5 text-sm text-fergbutcher-green-400 pb-2.5">
            <CalendarRange className="h-4 w-4" /> {rangeLabel}{dates.length >= 62 ? ' (first 62 days shown)' : ''}
          </p>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="ml-auto inline-flex items-center gap-2 text-sm text-fergbutcher-green-600 hover:text-fergbutcher-green-800 px-3 py-2 rounded-lg hover:bg-fergbutcher-green-50 disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : lastRefresh
              ? `Updated ${new Date(lastRefresh).toLocaleTimeString('en-NZ', { hour: 'numeric', minute: '2-digit' })}`
              : 'Refresh'}
          </button>
        </div>
        {refreshError && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{refreshError}</p>}
        {groups.error && !showGroups && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Saved name groupings could not be loaded, so totals use names exactly as typed. {groups.error}
          </p>
        )}
      </div>

      {result.warnings.length > 0 && (
        <details className="group bg-amber-50 border border-amber-300 rounded-2xl overflow-hidden">
          <summary className="cursor-pointer list-none flex items-center gap-3 px-5 py-4 text-amber-900 font-semibold">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            {result.warnings.length} order{result.warnings.length !== 1 ? 's' : ''} need checking and may be missing from the totals
            <span className="ml-auto text-sm font-normal text-amber-700 group-open:hidden">Show</span>
            <span className="ml-auto text-sm font-normal text-amber-700 hidden group-open:inline">Hide</span>
          </summary>
          <ul className="divide-y divide-amber-200 border-t border-amber-200">
            {result.warnings.map((w, i) => (
              <li key={`${w.orderId}-${i}`} className="px-5 py-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <span className="font-medium text-fergbutcher-black-900">{w.customerName}</span>
                <span className="text-amber-800">{w.reason}</span>
                <span className="text-amber-700 ml-auto">{w.date ? formatShortDate(w.date) : 'No date'} &middot; Order #{w.orderId}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {ordersLoading && orders.length === 0 ? (
        <div className="flex items-center justify-center gap-3 py-16 text-fergbutcher-green-400">
          <Loader2 className="h-6 w-6 animate-spin" /> Loading orders...
        </div>
      ) : (
        <div className="space-y-6">
          {result.days.map((day) => <ProductionDaySection key={day.date} day={day} groupedKeys={groupedKeys} />)}
        </div>
      )}

      <NameGroupsModal open={showGroups} onClose={() => setShowGroups(false)} suggestions={suggestions} groups={groups} />
      {showPrint && <ProductionPrint days={result.days} rangeLabel={rangeLabel} onClose={() => setShowPrint(false)} />}
    </div>
  );
};

export default Production;
