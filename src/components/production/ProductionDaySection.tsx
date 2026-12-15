import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Layers, MessageSquareText } from 'lucide-react';
import { ProductionDay, ProductionLine, formatQty } from '../../utils/productionList';
import { formatDayHeading } from './productionDates';

const LineRow: React.FC<{ line: ProductionLine; grouped: boolean }> = ({ line, grouped }) => {
  const [open, setOpen] = useState(false);
  const done = line.toMake === 0;
  const expandable = grouped || line.sourceNames.length > 1;

  return (
    <li className={`transition-opacity ${done ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-4 px-4 sm:px-6 py-4">
        <div className="w-24 sm:w-28 flex-shrink-0 text-right">
          {done ? (
            <CheckCircle2 className="h-9 w-9 text-fergbutcher-green-500 ml-auto" aria-label="All prepared" />
          ) : (
            <span className="text-3xl sm:text-4xl font-bold text-fergbutcher-black-900 tabular-nums leading-none">
              {formatQty(line.toMake)}
            </span>
          )}
          <p className="text-sm text-fergbutcher-green-400 mt-1">{line.unit || 'no unit'}</p>
        </div>

        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => expandable && setOpen((v) => !v)}
            className={`text-left w-full group ${expandable ? 'cursor-pointer' : 'cursor-default'}`}
            aria-expanded={expandable ? open : undefined}
          >
            <span className={`flex items-center gap-2 text-xl sm:text-2xl font-semibold leading-tight ${done ? 'line-through decoration-fergbutcher-green-300 text-fergbutcher-green-500' : 'text-fergbutcher-black-900'}`}>
              {line.name}
              {expandable && (
                <span className="inline-flex items-center gap-1 text-xs font-medium no-underline text-fergbutcher-gold-700 bg-fergbutcher-gold-100 px-2 py-0.5 rounded-full">
                  <Layers className="h-3 w-3" />
                  {line.sourceNames.length} name{line.sourceNames.length !== 1 ? 's' : ''}
                  <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
                </span>
              )}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm">
            <span className="text-fergbutcher-green-400">
              {line.orderCount} order{line.orderCount !== 1 ? 's' : ''}
            </span>
            {line.prepared > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-fergbutcher-green-600 bg-fergbutcher-green-50 border border-fergbutcher-green-200 px-2 py-0.5 rounded-md">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {formatQty(line.prepared)} prepared
              </span>
            )}
            {line.prepared > 0 && (
              <span className="text-fergbutcher-green-400">Total {formatQty(line.total)}</span>
            )}
          </div>

          {open && (
            <div className="mt-3 p-3 rounded-lg bg-fergbutcher-gold-50 border border-fergbutcher-gold-200">
              <p className="text-xs uppercase tracking-wide font-medium text-fergbutcher-gold-700 mb-1">Includes orders typed as</p>
              <ul className="text-sm text-fergbutcher-black-900 space-y-0.5">
                {line.sourceNames.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}

          {line.notes.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {line.notes.map((note) => (
                <li key={note} className="flex gap-2 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <MessageSquareText className="h-4 w-4 flex-shrink-0 mt-0.5 text-amber-600" />
                  <span className="whitespace-pre-line">{note}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </li>
  );
};

interface Props {
  day: ProductionDay;
  groupedKeys: Set<string>;
}

const ProductionDaySection: React.FC<Props> = ({ day, groupedKeys }) => {
  const { title, subtitle } = formatDayHeading(day.date);
  const remaining = day.lines.filter((l) => l.toMake > 0).length;

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-fergbutcher-gold-200 overflow-hidden">
      <header className="flex flex-wrap items-end justify-between gap-2 px-4 sm:px-6 py-4 bg-fergbutcher-green-600 text-white">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold leading-tight">{title}</h2>
          {subtitle && <p className="text-fergbutcher-gold-200 text-sm mt-0.5">{subtitle}</p>}
        </div>
        <p className="text-sm text-fergbutcher-gold-100">
          {day.orderCount} order{day.orderCount !== 1 ? 's' : ''}
          {day.lines.length > 0 && <> &middot; {remaining === 0 ? 'all prepared' : `${remaining} of ${day.lines.length} items to make`}</>}
        </p>
      </header>

      {day.lines.length === 0 ? (
        <p className="px-6 py-10 text-center text-lg text-fergbutcher-green-400">Nothing to prepare for this day.</p>
      ) : (
        <ul className="divide-y divide-fergbutcher-gold-100">
          {day.lines.map((line) => (
            <LineRow key={line.key} line={line} grouped={groupedKeys.has(line.groupKey)} />
          ))}
        </ul>
      )}
    </section>
  );
};

export default ProductionDaySection;
