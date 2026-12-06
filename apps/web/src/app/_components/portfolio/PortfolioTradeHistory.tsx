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

const PortfolioTradeHistory = () => {
  return (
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
  );
};

export default PortfolioTradeHistory;
