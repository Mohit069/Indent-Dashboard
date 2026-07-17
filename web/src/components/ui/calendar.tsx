import { DayPicker } from 'react-day-picker';
import { cn } from '@/lib/utils';

type CalendarProps = React.ComponentProps<typeof DayPicker>;

/**
 * react-day-picker, restyled onto the glass surface.
 *
 * A thin wrapper: it owns the look (class names + the tokens in index.css) and
 * passes everything else straight through, so callers stay in control of `mode`,
 * `selected`, `disabled`, and the has-data `modifiers`.
 */
export function Calendar({ className, classNames, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays
      className={cn('p-1', className)}
      classNames={{
        months: 'flex flex-col',
        month_caption: 'flex items-center justify-center h-9',
        caption_label: 'text-sm font-semibold text-slate-100',
        nav: 'absolute inset-x-1 top-1 flex items-center justify-between',
        button_previous:
          'inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-100 disabled:opacity-30',
        button_next:
          'inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-100 disabled:opacity-30',
        month_grid: 'w-full border-collapse mt-1',
        weekday: 'text-[0.7rem] font-medium uppercase tracking-wider text-slate-500 pb-1',
        day: 'text-center',
        day_button:
          'inline-flex items-center justify-center rounded-lg text-sm text-slate-300 transition-colors',
        today: 'font-semibold',
        disabled: 'text-slate-700',
        ...classNames,
      }}
      {...props}
    />
  );
}
