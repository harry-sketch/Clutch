const PortfolioPositions = () => {
  return (
    <section className="mt-10">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Your positions</h2>

          <p className="mt-1 text-sm text-zinc-500">
            Monitor your market holdings.
          </p>
        </div>

        <span className="rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-400">
          2 positions
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-500">
              YOUTUBE · LIVESTREAM
            </span>

            <span className="rounded-md bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-400">
              Awaiting resolution
            </span>
          </div>

          <h3 className="mt-5 text-lg leading-relaxed font-medium text-white">
            Will the streamer visibly fall or lose balance again before the
            deadline?
          </h3>

          <p className="mt-2 text-xs text-zinc-600">
            Expired on Dec 6, 2026 · 4:00 PM
          </p>

          <div className="mt-5 space-y-4 border-t border-zinc-800 pt-5">
            {/* YES holdings */}
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-400">
                YES
              </span>

              <div className="flex-1">
                <p className="text-sm font-medium text-white">
                  8.468494 shares
                </p>

                <p className="mt-1 text-xs text-zinc-500">Avg. entry 59.04¢</p>
              </div>

              <div className="text-right">
                <p className="text-sm font-medium text-white">$5.00</p>

                <p className="mt-1 text-xs text-zinc-500">Invested</p>
              </div>
            </div>

            {/* NO holdings */}
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400">
                NO
              </span>

              <div className="flex-1">
                <p className="text-sm font-medium text-white">
                  10.412396 shares
                </p>

                <p className="mt-1 text-xs text-zinc-500">Avg. entry 48.02¢</p>
              </div>

              <div className="text-right">
                <p className="text-sm font-medium text-white">$5.00</p>

                <p className="mt-1 text-xs text-zinc-500">Invested</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-amber-500/10 bg-amber-500/5 p-4">
            <div>
              <p className="text-xs text-zinc-400">Profit & Loss</p>

              <p className="mt-1 font-medium text-amber-400">Pending</p>
            </div>

            <p className="max-w-36 text-right text-xs leading-relaxed text-zinc-500">
              Waiting for the final market outcome.
            </p>
          </div>
        </article>

        {/* Closed position */}
        <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-500">
              YOUTUBE · GAMING
            </span>

            <span className="rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
              Position closed
            </span>
          </div>

          <h3 className="mt-5 text-lg leading-relaxed font-medium text-white">
            Will the streamer reach a new checkpoint in Chain Together before
            the deadline?
          </h3>

          <div className="mt-5 rounded-xl border border-red-500/10 bg-red-500/5 p-4">
            <p className="text-xs text-zinc-400">Realized P&L</p>

            <div className="mt-2 flex items-end justify-between">
              <p className="text-3xl font-semibold text-red-400">-$0.61</p>

              <span className="rounded-md bg-red-500/10 px-2 py-1 text-xs text-red-400">
                -6.05%
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div>
              <p className="text-xs text-zinc-500">Invested</p>
              <p className="mt-2 font-medium text-white">$10.00</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Received</p>
              <p className="mt-2 font-medium text-white">$9.39</p>
            </div>

            <div>
              <p className="text-xs text-zinc-500">Remaining shares</p>
              <p className="mt-2 font-medium text-white">0</p>
            </div>
          </div>

          <div className="mt-5 space-y-3 border-t border-zinc-800 pt-4">
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">YES realized P&L</span>

              <span className="text-red-400">-$0.274720</span>
            </div>

            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">NO realized P&L</span>

              <span className="text-red-400">-$0.330398</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
};

export default PortfolioPositions;
