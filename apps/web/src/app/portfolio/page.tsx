import PortfolioHeading from "../_components/portfolio/PortfolioHeading";
import PortfolioOverview from "../_components/portfolio/PortfolioOverview/PortfolioOverview";

const transactions = [
  {
    id: "1",
    action: "SELL",
    side: "NO",
    shares: "7.998690",
    amount: "+4.669602",
    time: "05:15 PM",
  },
  {
    id: "2",
    action: "BUY",
    side: "NO",
    shares: "7.998690",
    amount: "-5.000000",
    time: "05:13 PM",
  },
  {
    id: "3",
    action: "SELL",
    side: "YES",
    shares: "4.297130",
    amount: "+2.191120",
    time: "05:11 PM",
  },
  {
    id: "4",
    action: "SELL",
    side: "YES",
    shares: "4.297130",
    amount: "+2.534160",
    time: "05:09 PM",
  },
  {
    id: "5",
    action: "BUY",
    side: "YES",
    shares: "8.594260",
    amount: "-5.000000",
    time: "05:07 PM",
  },
];

const PortfolioPage = () => {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8 lg:px-8">
      <PortfolioHeading />

      <PortfolioOverview />

      {/* Positions overview */}
      <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
        <h2 className="text-sm font-medium text-zinc-300">
          Positions overview
        </h2>

        <div className="mt-5 grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs text-zinc-500">Active</p>

            <p className="mt-2 text-2xl font-semibold text-white">0</p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Awaiting resolution</p>

            <p className="mt-2 text-2xl font-semibold text-amber-400">1</p>
          </div>

          <div>
            <p className="text-xs text-zinc-500">Closed</p>

            <p className="mt-2 text-2xl font-semibold text-white">1</p>
          </div>
        </div>

        <div className="mt-5 flex h-2 gap-1 overflow-hidden rounded-full">
          <div className="w-1/2 rounded-full bg-amber-400" />
          <div className="w-1/2 rounded-full bg-zinc-600" />
        </div>
      </section>

      {/* Positions */}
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
          {/* Expired position */}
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

                  <p className="mt-1 text-xs text-zinc-500">
                    Avg. entry 59.04¢
                  </p>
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

                  <p className="mt-1 text-xs text-zinc-500">
                    Avg. entry 48.02¢
                  </p>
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

      {/* Trade history */}
      <section className="mt-10">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-white">Trade history</h2>

          <p className="mt-1 text-sm text-zinc-500">
            Your recent confirmed transactions.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
          <div className="overflow-x-auto">
            <table className="w-full min-w-162.5 text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-900/50 text-xs text-zinc-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Transaction</th>
                  <th className="px-5 py-4 font-medium">Side</th>
                  <th className="px-5 py-4 font-medium">Shares</th>
                  <th className="px-5 py-4 font-medium">Amount</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 font-medium">Time</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-zinc-800">
                {transactions.map((transaction) => (
                  <tr
                    className="transition hover:bg-zinc-900/50"
                    key={transaction.id}
                  >
                    <td className="px-5 py-5">
                      <span className="font-medium text-white">
                        {transaction.action}
                      </span>
                    </td>

                    <td className="px-5 py-5">
                      <span
                        className={`rounded-md px-2 py-1 text-xs font-medium ${
                          transaction.side === "YES"
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-red-500/10 text-red-400"
                        }`}
                      >
                        {transaction.side}
                      </span>
                    </td>

                    <td className="px-5 py-5 text-zinc-300 tabular-nums">
                      {transaction.shares}
                    </td>

                    <td
                      className={`px-5 py-5 font-medium tabular-nums ${
                        transaction.action === "SELL"
                          ? "text-emerald-400"
                          : "text-zinc-300"
                      }`}
                    >
                      {transaction.amount} USDC
                    </td>

                    <td className="px-5 py-5">
                      <span className="flex items-center gap-2 text-xs text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Confirmed
                      </span>
                    </td>

                    <td className="px-5 py-5 text-xs text-zinc-500">
                      {transaction.time}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-10 border-t border-zinc-800 py-6 text-center">
        <p className="text-xs text-zinc-600">Powered by Phix.ai</p>

        <p className="mt-2 text-xs text-zinc-600">
          Preview data · P&L excludes network fees
        </p>
      </footer>
    </main>
  );
};

export default PortfolioPage;
