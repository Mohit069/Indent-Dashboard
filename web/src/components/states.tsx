import { motion } from 'framer-motion';
import { AlertTriangle, RotateCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Skipped } from '@/lib/schemas';

/** Matches the real table's geometry, so nothing jumps when the data lands. */
export function TableSkeleton() {
  return (
    <div className="glass overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="space-y-3 p-5">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-[94%]" />
        <Skeleton className="h-3 w-[97%]" />
        <Skeleton className="h-3 w-[90%]" />
        <Skeleton className="h-3 w-[95%]" />
        <Skeleton className="h-3 w-[88%]" />
      </div>
    </div>
  );
}

/**
 * Rows the sheet holds that the app cannot show on any date, because their date
 * cell is empty or unreadable.
 *
 * Without this, those rows are simply invisible — present in the spreadsheet,
 * absent from the app, and nothing anywhere says so. This is the only thing that
 * closes that gap, and it stays up until the sheet is fixed.
 */
export function SkippedRowsNotice({ skipped, dateHeader }: { skipped: Skipped; dateHeader: string }) {
  if (skipped.blank === 0 && skipped.invalid === 0) return null;

  const messages: string[] = [];
  if (skipped.blank > 0) {
    messages.push(
      `${skipped.blank} ${skipped.blank === 1 ? 'row is' : 'rows are'} hidden because the “${dateHeader}” column is empty.`,
    );
  }
  if (skipped.invalid > 0) {
    messages.push(
      `${skipped.invalid} ${skipped.invalid === 1 ? 'row is' : 'rows are'} hidden because the “${dateHeader}” column could not be read as a date.`,
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="glass flex items-start gap-2.5 border-amber-400/20 bg-amber-500/[0.06] px-4 py-3"
      role="status"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
      <div className="space-y-0.5 text-sm text-amber-100/85">
        {messages.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>
    </motion.div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="glass flex flex-col items-center justify-center border-rose-400/20 bg-rose-500/[0.05] px-6 py-14 text-center"
    >
      <div className="grid size-12 place-items-center rounded-2xl bg-rose-500/10 ring-1 ring-rose-400/20">
        <AlertTriangle className="size-5 text-rose-300" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-slate-100">Could not load responses</h2>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{message}</p>
      <Button variant="glass" size="sm" onClick={onRetry} className="mt-5">
        <RotateCw className="size-3.5" />
        Try again
      </Button>
    </motion.div>
  );
}
