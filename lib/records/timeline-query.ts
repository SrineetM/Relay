import { infiniteQueryOptions } from "@tanstack/react-query";
import type { TRPCClient } from "@trpc/client";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";
import type { AppRouter } from "@/server/api/root";
import type { RecordFilters } from "./contracts";

export function timelineQueryOptions(
  trpc: TRPCOptionsProxy<AppRouter>,
  client: TRPCClient<AppRouter>,
  filters: RecordFilters,
) {
  const input = { ...filters, limit: 5 };
  return infiniteQueryOptions({
    queryKey: trpc.records.list.infiniteQueryKey(input),
    initialPageParam: undefined as string | undefined,
    // Keep TanStack's page direction out of the strict records.list input.
    queryFn: ({ pageParam, signal }) => client.records.list.query(
      { ...input, ...(pageParam === undefined ? {} : { cursor: pageParam }) },
      { signal },
    ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}
