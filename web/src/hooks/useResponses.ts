import { useQuery } from '@tanstack/react-query';
import { fetchDay, queryKeys } from '@/lib/api';
import { todayKey } from '@/lib/format';

const REFRESH_MS = 30_000;

/**
 * The form responses for one date, read live from the Google Sheet.
 *
 * Today polls every 30 seconds (requirement #8), so a new submission, an edit, or
 * a deletion appears on its own within half a minute. A historical date does not
 * poll — it is fetched fresh the moment it is selected, then left alone until the
 * user asks for it again with the Refresh button.
 *
 * Nothing is cached: `staleTime: 0` and `gcTime: 0` mean there is no stored copy
 * to serve, so selecting a date — even one viewed a minute ago — always hits the
 * sheet. A row added, edited, or deleted can never be masked by a stale one.
 */
export function useResponses(date: string) {
  const isToday = date === todayKey();

  return useQuery({
    queryKey: queryKeys.day(date),
    queryFn: () => fetchDay(date),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: isToday ? REFRESH_MS : false,
    // A hidden tab polling all night is pure waste; it refetches on focus anyway.
    refetchIntervalInBackground: false,
    // Focus refetch counts as auto-refresh, so it follows the same rule: today
    // yes, history no.
    refetchOnWindowFocus: isToday,
    refetchOnMount: 'always',
    retry: 2,
  });
}
