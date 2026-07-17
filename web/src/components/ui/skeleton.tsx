import { cn } from '@/lib/utils';

/**
 * A shimmer, not a pulse.
 *
 * The sweep implies "loading, left to right, nearly there" in a way a fading grey
 * block doesn't. It reads as progress rather than as something broken.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('relative overflow-hidden rounded-lg bg-white/[0.06]', className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.09] to-transparent" />
    </div>
  );
}
