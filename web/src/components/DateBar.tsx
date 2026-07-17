import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  formatChipDate,
  formatDateLong,
  parseDateKey,
  recentDatesFrom,
  toDateKey,
  todayKey,
} from '@/lib/format';
import { cn } from '@/lib/utils';

interface Props {
  date: string;
  onDateChange: (date: string) => void;
  /** Every day that actually has responses (from the API). Powers the shortcuts + dots. */
  availableDates: string[];
}

export function DateBar({ date, onDateChange, availableDates }: Props) {
  const [open, setOpen] = useState(false);
  const today = todayKey();
  const selected = parseDateKey(date) ?? new Date();

  /*
   * The last three days that ACTUALLY have responses (requirement #7), oldest
   * first. Derived from the API's availableDates, not the clock — so an empty day
   * is skipped, and the set rolls forward on its own as new responses arrive. The
   * component re-renders on every refetch, so shortly after a new day's first
   * response lands, the chips update with nothing to store or migrate.
   */
  const recent = recentDatesFrom(availableDates, 3);

  // Days the calendar marks with a dot, so you can see at a glance which days hold
  // data before clicking. Same source as the chips, so they never disagree.
  const dataDays = useMemo(
    () => availableDates.map(parseDateKey).filter((d): d is Date => d !== null),
    [availableDates],
  );

  /*
   * The furthest day the calendar allows. Normally today, but if a requester
   * entered a future indent Date the sheet genuinely contains that day, so we let
   * it be reachable rather than hiding real data behind a disabled cell.
   */
  const lastAvailable = availableDates.length ? availableDates[availableDates.length - 1] : null;
  const maxKey = lastAvailable && lastAvailable > today ? lastAvailable : today;
  const maxDate = parseDateKey(maxKey) ?? new Date();

  const step = (days: number) => {
    const next = new Date(selected);
    next.setDate(next.getDate() + days);
    const nextKey = toDateKey(next);
    if (nextKey > maxKey) return;
    onDateChange(nextKey);
  };

  return (
    <div className="glass p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          {/* Day-stepping: "what about yesterday?" is one click, not open-hunt-click. */}
          <Button
            variant="glass"
            size="icon"
            onClick={() => step(-1)}
            aria-label="Previous day"
            className="shrink-0"
          >
            <ChevronLeft />
          </Button>

          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button variant="glass" className="min-w-0 flex-1 justify-start sm:min-w-[15rem]">
                <CalendarDays className="text-sky-300" />
                <span className="truncate font-semibold text-slate-100">{formatDateLong(date)}</span>
                {date === today && (
                  <span className="ml-auto shrink-0 rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-sky-300">
                    Today
                  </span>
                )}
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto">
              <Calendar
                mode="single"
                selected={selected}
                defaultMonth={selected}
                onSelect={(next) => {
                  if (!next) return; // re-clicking the selected day would otherwise clear it
                  onDateChange(toDateKey(next));
                  setOpen(false);
                }}
                disabled={{ after: maxDate }}
                modifiers={{ hasData: dataDays }}
                modifiersClassNames={{ hasData: 'has-data' }}
              />
            </PopoverContent>
          </Popover>

          <Button
            variant="glass"
            size="icon"
            onClick={() => step(1)}
            disabled={date >= maxKey}
            aria-label="Next day"
            className="shrink-0"
          >
            <ChevronRight />
          </Button>
        </div>

        {date !== today && (
          <Button variant="ghost" size="sm" onClick={() => onDateChange(today)} className="self-start">
            Jump to today
          </Button>
        )}
      </div>

      {/* ── Recent Dates ─────────────────────────────────────────────────────── */}
      {recent.length > 0 && (
        <div className="mt-4 border-t border-white/[0.06] pt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recent Dates
          </h2>

          {/*
            Grid, not flex: up to three equal columns means the chips share the row
            evenly on a phone and stay the same width as each other, rather than
            each one sizing to its own label and leaving a ragged edge.
          */}
          <div
            className={cn(
              'mt-2.5 grid gap-2 sm:inline-grid sm:auto-cols-fr sm:grid-flow-col sm:gap-2.5',
              recent.length === 1 && 'grid-cols-1',
              recent.length === 2 && 'grid-cols-2',
              recent.length >= 3 && 'grid-cols-3',
            )}
          >
            {recent.map((item) => {
              // The chip is active purely because it equals the selected date — it
              // holds no state of its own. That keeps it in lockstep with the
              // calendar, the arrows, and the URL for free: there is only ever one
              // source of truth for "what day are we looking at".
              const isActive = item === date;

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onDateChange(item)}
                  aria-pressed={isActive}
                  className={cn(
                    'group relative flex items-center justify-center gap-1.5 overflow-hidden rounded-xl border px-3 py-2.5',
                    'text-sm font-medium backdrop-blur-xl transition-all duration-200',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a12]',
                    'hover:-translate-y-0.5 active:translate-y-0',
                    isActive
                      ? 'border-sky-400/40 bg-sky-500/[0.14] text-sky-100 shadow-lg shadow-sky-500/10'
                      : 'border-white/10 bg-white/[0.05] text-slate-300 shadow-lg shadow-black/20 hover:border-white/20 hover:bg-white/[0.09] hover:text-slate-100',
                  )}
                >
                  {/*
                    The selection highlight is a shared layoutId, so it SLIDES from
                    the old chip to the new one instead of cross-fading. That motion
                    is what makes the chips read as one control with a position,
                    rather than independent buttons that happen to light up.
                  */}
                  {isActive && (
                    <motion.span
                      layoutId="recent-date-active"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-xl bg-sky-500/[0.12]"
                    />
                  )}

                  <CalendarDays
                    className={cn(
                      'size-3.5 shrink-0 transition-colors',
                      isActive ? 'text-sky-300' : 'text-slate-500 group-hover:text-slate-400',
                    )}
                  />
                  <span className="tnum whitespace-nowrap">{formatChipDate(item)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
