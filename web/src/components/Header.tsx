import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/utils';

interface Props {
  /** When the spreadsheet file itself was last edited. */
  sourceUpdatedAt: string | null;
  isFetching: boolean;
  /** Today is selected, so the view is polling live. */
  isLive: boolean;
  onRefresh: () => void;
}

export function Header({ sourceUpdatedAt, isFetching, isLive, onRefresh }: Props) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-slate-500">
          Artizia
        </p>
        <h1 className="text-lg font-semibold tracking-tight text-slate-50 sm:text-xl">
          Purchase Indent Form
        </h1>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="glass flex items-center gap-2 rounded-xl px-3 py-2">
          <span className="relative flex size-2 shrink-0">
            {isLive && (
              <span className="absolute inline-flex size-full animate-pulse-ring rounded-full bg-emerald-400" />
            )}
            <span
              className={cn(
                'relative inline-flex size-2 rounded-full',
                isLive ? 'bg-emerald-400' : 'bg-slate-500',
              )}
            />
          </span>
          <p className="text-xs text-slate-400">
            Sheet updated{' '}
            <span className="tnum font-medium text-slate-200">{formatClock(sourceUpdatedAt)}</span>
          </p>
        </div>

        {/* The manual Refresh button (requirement #8), alongside the 30s auto-poll. */}
        <Button
          variant="glass"
          size="icon"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label="Refresh"
          title="Refresh now"
        >
          <motion.span
            animate={isFetching ? { rotate: 360 } : { rotate: 0 }}
            transition={
              isFetching ? { duration: 0.9, repeat: Infinity, ease: 'linear' } : { duration: 0.2 }
            }
            className="grid place-items-center"
          >
            <RefreshCw className="size-4" />
          </motion.span>
        </Button>
      </div>
    </header>
  );
}
