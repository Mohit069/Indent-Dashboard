import { motion } from 'framer-motion';
import { TriangleAlert } from 'lucide-react';
import { formatCell, isBlank, looksNumeric } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DayResponse } from '@/lib/schemas';

interface Props {
  data: DayResponse;
}

/**
 * The form response sheet, rendered as a table.
 *
 * The columns come from the sheet's header row, in the sheet's order; the rows
 * come in the sheet's row order; the values are the sheet's own display text.
 * There is no column schema in this file — it renders whatever the API sends.
 *
 * That is what makes adding, renaming, reordering, or deleting a question in the
 * form require no change here at all. This component is a mirror, not an
 * interpreter: it never sums, classifies, or relabels a thing.
 */
export function ResponsesTable({ data }: Props) {
  const { sheetName, found, dateColumnFound, dateHeader, columns, rows } = data;
  const hasRows = rows.length > 0;

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="glass overflow-hidden"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-white/[0.07] px-5 py-4">
        {/* The tab's own name, exactly as it appears in the spreadsheet. */}
        <h2 className="text-sm font-semibold tracking-tight text-slate-100">
          {sheetName || 'Responses'}
        </h2>
        {hasRows && (
          <span className="tnum text-xs text-slate-500">
            {rows.length} {rows.length === 1 ? 'response' : 'responses'}
            {!dateColumnFound && ' · all'}
          </span>
        )}
      </header>

      {/*
        The date column is missing (renamed, or a sheet without one). The API then
        mirrors every response rather than filtering, and we say so — a mirror that
        silently shows everything on a "date" view would be misleading.
      */}
      {found && !dateColumnFound && columns.length > 0 && (
        <div
          className="flex items-start gap-2.5 border-b border-amber-400/15 bg-amber-500/[0.05] px-5 py-3 text-sm text-amber-100/85"
          role="status"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
          <p>
            The date column{' '}
            <span className="font-medium text-amber-100">“{dateHeader}”</span> was not found, so date
            filtering is off and every response is shown. Rename a column to{' '}
            <span className="font-medium text-amber-100">{dateHeader}</span> (or update the backend
            config) to filter by day.
          </p>
        </div>
      )}

      {!found ? (
        <p className="px-5 py-10 text-center text-sm text-amber-300/80">
          No response sheet was found in the spreadsheet.
        </p>
      ) : columns.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          The response sheet has no columns yet.
        </p>
      ) : hasRows ? (
        /*
         * The table scrolls inside its own box, both ways. A wide sheet (this form
         * has 11 columns) must never make the PAGE scroll sideways — on a phone
         * that turns the whole dashboard into a horizontal drag.
         */
        <div className="max-h-[34rem] overflow-auto overscroll-contain">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10">
              <tr>
                {columns.map((column, columnIndex) => (
                  <th
                    key={columnIndex}
                    scope="col"
                    className={cn(
                      'whitespace-nowrap border-b border-white/10 bg-[#0e1526]/95 px-4 py-2.5 text-left backdrop-blur',
                      'text-[0.7rem] font-semibold uppercase tracking-wider text-slate-400',
                      // Sheets-like column separators, at a fraction of Sheets'
                      // contrast — enough to guide the eye down a column without the
                      // page turning into a grid of boxes.
                      'border-r border-r-white/[0.05] last:border-r-0',
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="border-b border-white/[0.04] transition-colors last:border-0 hover:bg-white/[0.04]"
                >
                  {columns.map((_, columnIndex) => {
                    // Indexed by column, not by name: a row is an array, so a
                    // duplicate or renamed header cannot misalign a value.
                    const value = row[columnIndex];

                    return (
                      <td
                        key={columnIndex}
                        className={cn(
                          'border-r border-r-white/[0.04] px-4 py-2.5 align-top last:border-r-0',
                          looksNumeric(value)
                            ? 'tnum whitespace-nowrap text-right font-medium text-slate-100'
                            : 'text-slate-200',
                          // Free text (Description of ITEM) wraps rather than forcing
                          // the table ever wider.
                          !looksNumeric(value) && 'min-w-[9rem] max-w-[24rem]',
                          // A blank must read as "nothing here", never as a value.
                          isBlank(value) && 'text-slate-600',
                        )}
                      >
                        {formatCell(value)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-5 py-10 text-center text-sm text-slate-500">
          No responses on this date.
        </p>
      )}
    </motion.section>
  );
}
