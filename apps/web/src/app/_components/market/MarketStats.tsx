import { formatAmount, type TStatus } from "@phix/shared";

interface Props {
  volume: number | null;
  liquidity: number | null;
  status: TStatus | null;
}

const statusConfig = {
  active: {
    label: "Active",
    className: "text-emerald-400",
  },
  expired: {
    label: "Expired",
    className: "text-amber-400",
  },
  resolved: {
    label: "Resolved",
    className: "text-blue-400",
  },
};

const MarketStats = ({ status, liquidity, volume }: Props) => {
  const config = status ? statusConfig[status] : null;
  return (
    <div className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-6 sm:grid-cols-3">
      <div>
        <p className="text-xs text-zinc-500">Volume</p>
        <p className="mt-2 text-lg font-medium">{formatAmount(volume)}</p>
      </div>

      <div>
        <p className="text-xs text-zinc-500">Liquidity</p>
        <p className="mt-2 text-lg font-medium">{formatAmount(liquidity)}</p>
      </div>

      <div>
        <p className="text-xs text-zinc-500">Market status</p>

        <p
          className={`mt-2 text-lg font-medium ${
            config?.className ?? "text-zinc-500"
          }`}
        >
          {config?.label ?? "—"}
        </p>
      </div>
    </div>
  );
};

export default MarketStats;
