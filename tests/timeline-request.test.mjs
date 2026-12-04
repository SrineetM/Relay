import assert from "node:assert/strict";
import test from "node:test";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { initTRPC } from "@trpc/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import { recordsListInput } from "../lib/records/contracts.ts";
import { timelineQueryOptions } from "../lib/records/timeline-query.ts";

test("the timeline sends only documented inputs for first and subsequent pages", async () => {
  const requests = [];
  const t = initTRPC.create();
  const router = t.router({
    records: t.router({
      list: t.procedure.input(recordsListInput).query(({ input }) => ({
        items: [],
        nextCursor: input.cursor ? null : "signed-next-page",
      })),
    }),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const client = createTRPCClient({
    links: [httpBatchLink({
      url: "http://relay.test/api/trpc",
      fetch(url, init) {
        const req = new Request(url, init);
        const input = new URL(req.url).searchParams.get("input");
        requests.push(JSON.parse(input)["0"]);
        return fetchRequestHandler({ endpoint: "/api/trpc", req, router });
      },
    })],
  });
  const trpc = createTRPCOptionsProxy({ client, queryClient });

  const defaultFilters = { kind: undefined, sourceKey: undefined, from: undefined, to: undefined };
  const combinedFilters = { kind: "lab", sourceKey: "lab", from: "2026-09-18", to: "2026-11-18" };

  try {
    for (const filters of [defaultFilters, combinedFilters]) {
      const observer = new InfiniteQueryObserver(queryClient, timelineQueryOptions(trpc, client, filters));
      const first = await observer.refetch({ throwOnError: true });
      assert.equal(first.hasNextPage, true);
      const final = await observer.fetchNextPage({ throwOnError: true });
      assert.deepEqual(final.data.pageParams, [undefined, "signed-next-page"]);
      assert.equal(final.hasNextPage, false);
    }
    assert.deepEqual(requests, [
      { limit: 5 },
      { limit: 5, cursor: "signed-next-page" },
      { ...combinedFilters, limit: 5 },
      { ...combinedFilters, limit: 5, cursor: "signed-next-page" },
    ]);

    for (const input of [{ direction: "forward" }, { ownerId: "other-user" }, { cursor: null }, { from: "" }]) {
      await assert.rejects(client.records.list.query(input), (error) => error.data?.code === "BAD_REQUEST");
    }
  } finally {
    queryClient.clear();
  }
});
