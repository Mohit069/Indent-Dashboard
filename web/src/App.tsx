import { useEffect, useState } from 'react';
import { Header } from '@/components/Header';
import { DateBar } from '@/components/DateBar';
import { ResponsesTable } from '@/components/ResponsesTable';
import { ErrorState, SkippedRowsNotice, TableSkeleton } from '@/components/states';
import { useResponses } from '@/hooks/useResponses';
import { todayKey } from '@/lib/format';
import { cn } from '@/lib/utils';

export default function App() {
  /**
   * The selected date lives in the URL, so a link opens on the day it was sent for,
   * browser back/forward work, and the view is shareable (requirement #11's future
   * "multiple dashboards" and deep links get this for free).
   */
  const [date, setDate] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('date');
    return fromUrl && /^\d{4}-\d{2}-\d{2}$/.test(fromUrl) ? fromUrl : todayKey();
  });

  // Changing the date changes the query key, which issues a fresh request. There is
  // no cached copy to fall back on — every date change hits the sheet.
  const { data, error, isPending, isFetching, refetch } = useResponses(date);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('date', date);
    window.history.replaceState({}, '', url);
  }, [date]);

  useEffect(() => {
    const onPop = () => {
      const fromUrl = new URLSearchParams(window.location.search).get('date');
      if (fromUrl && /^\d{4}-\d{2}-\d{2}$/.test(fromUrl)) setDate(fromUrl);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Header
        sourceUpdatedAt={data?.sourceUpdatedAt ?? null}
        isFetching={isFetching}
        isLive={date === todayKey()}
        onRefresh={() => void refetch()}
      />

      <DateBar date={date} onDateChange={setDate} availableDates={data?.availableDates ?? []} />

      {data && <SkippedRowsNotice skipped={data.skipped} dateHeader={data.dateHeader} />}

      {isPending ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Something went wrong.'}
          onRetry={() => void refetch()}
        />
      ) : (
        <div
          className={cn(
            'transition-opacity duration-200',
            // A background refresh dims very slightly, so you can tell the view is
            // updating without the table disappearing under you.
            isFetching && 'opacity-90',
          )}
        >
          {data && <ResponsesTable data={data} />}
        </div>
      )}

      <footer className="mt-auto pt-4 text-center text-xs text-slate-600">
        Read-only · Live mirror of the Google Form sheet · Today refreshes every 30 seconds
      </footer>
    </div>
  );
}
