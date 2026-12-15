import React from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { ProductionDay, formatQty } from '../../utils/productionList';
import { formatDayHeading } from './productionDates';

interface Props {
  days: ProductionDay[];
  rangeLabel: string;
  onClose: () => void;
}

const exact = { printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' } as React.CSSProperties;

const ProductionPrint: React.FC<Props> = ({ days, rangeLabel, onClose }) => {
  const content = (
    <div className="p-4 font-sans bg-white text-gray-900">
      <div className="flex items-center justify-between border-b-2 border-gray-800 pb-2 mb-4">
        <div className="flex items-center gap-3">
          <img src="/Fergbutcher_vector-01.png" alt="" className="h-10 w-auto" />
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: 700 }} className="leading-tight">Production List</h1>
            <p style={{ fontSize: '13px' }} className="text-gray-500 leading-tight">Confirmed and prepared orders</p>
          </div>
        </div>
        <p style={{ fontSize: '14px', fontWeight: 600 }}>{rangeLabel}</p>
      </div>

      {days.map((day) => {
        const { title, subtitle } = formatDayHeading(day.date);
        return (
          <div key={day.date} className="mb-6" style={{ breakInside: 'avoid-page' }}>
            <div className="flex items-baseline justify-between px-2 py-1 bg-gray-100 mb-1" style={exact}>
              <h2 style={{ fontSize: '20px', fontWeight: 700 }}>{title}{subtitle ? ` - ${subtitle}` : ''}</h2>
              <span style={{ fontSize: '13px' }} className="text-gray-600">{day.orderCount} order{day.orderCount !== 1 ? 's' : ''}</span>
            </div>
            {day.lines.length === 0 ? (
              <p style={{ fontSize: '15px' }} className="px-2 py-2 text-gray-500">Nothing to prepare.</p>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr style={{ fontSize: '12px' }} className="text-gray-500 uppercase text-left">
                    <th className="py-1 pl-2 font-medium" style={{ width: '8%' }}>Done</th>
                    <th className="py-1 px-2 font-medium text-right" style={{ width: '14%' }}>To make</th>
                    <th className="py-1 px-2 font-medium">Item</th>
                    <th className="py-1 pr-2 font-medium text-right" style={{ width: '24%' }}>Prepared / total</th>
                  </tr>
                </thead>
                <tbody>
                  {day.lines.map((line) => {
                    const done = line.toMake === 0;
                    return (
                      <tr key={line.key} className="border-t border-gray-300 align-top" style={{ breakInside: 'avoid' }}>
                        <td className="py-1.5 pl-2">
                          <div className="border-2 border-gray-600 rounded flex items-center justify-center" style={{ height: '24px', width: '24px', fontSize: '16px', fontWeight: 700 }}>
                            {done ? '\u2713' : ''}
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right" style={{ fontSize: '20px', fontWeight: 700 }}>
                          {done ? <span className="text-gray-400">0</span> : formatQty(line.toMake)}
                          <span style={{ fontSize: '12px', fontWeight: 400 }} className="block text-gray-500">{line.unit}</span>
                        </td>
                        <td className="py-1.5 px-2">
                          <span style={{ fontSize: '17px', fontWeight: 600 }} className={done ? 'line-through text-gray-500' : ''}>{line.name}</span>
                          <span style={{ fontSize: '12px' }} className="text-gray-500 ml-2">{line.orderCount} order{line.orderCount !== 1 ? 's' : ''}</span>
                          {line.notes.map((note) => (
                            <p key={note} style={{ fontSize: '13px', fontWeight: 600 }} className="mt-0.5 text-gray-800 whitespace-pre-line">Note: {note}</p>
                          ))}
                        </td>
                        <td className="py-1.5 pr-2 text-right" style={{ fontSize: '14px' }}>
                          {line.prepared > 0 ? (
                            <>
                              <span style={{ fontWeight: 700 }}>{formatQty(line.prepared)} PREPARED</span>
                              <span className="block text-gray-500">of {formatQty(line.total)}</span>
                            </>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        );
      })}

      <div className="mt-3 pt-1.5 border-t border-gray-200 text-center text-gray-400" style={{ fontSize: '11px' }}>
        Printed {new Date().toLocaleString('en-NZ', { timeZone: 'Pacific/Auckland' })} | Fergbutcher Pre-Order Management System
      </div>
    </div>
  );

  return createPortal(
    <div className="print-portal">
      <div className="print:hidden fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl shadow-xl w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col" style={{ maxWidth: '210mm' }}>
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center flex-shrink-0">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Print Preview</h3>
              <p className="text-sm text-gray-500 mt-0.5">Production List - {rangeLabel}</p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => window.print()}
                className="bg-fergbutcher-green-600 text-white px-4 py-2 rounded-lg hover:bg-fergbutcher-green-700 transition-colors flex items-center space-x-2"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close preview">
                <X className="h-6 w-6" />
              </button>
            </div>
          </div>
          <div className="overflow-y-auto flex-1">{content}</div>
        </div>
      </div>
      <div className="hidden print:block">{content}</div>
    </div>,
    document.body
  );
};

export default ProductionPrint;
