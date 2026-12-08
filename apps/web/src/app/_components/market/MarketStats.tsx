import { formatAmount, type TStatus } from "@phix/shared";

interface Props {
	volume: number | null;
	liquidity: number | null;
	status: TStatus | null;
}

const statusConfig = {
	active: {
		label: "Active",
		className: "text-yes-ink",
	},
	expired: {
		label: "Expired",
		className: "text-accent",
	},
	resolved: {
		label: "Resolved",
		className: "text-viewers-ink",
	},
};

const MarketStats = ({ status, liquidity, volume }: Props) => {
	const config = status ? statusConfig[status] : null;
	return (
		<div className="border-line mt-6 grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-3">
			<div>
				<p className="text-muted text-xs">Volume</p>
				<p className="mt-2 text-lg font-medium">{formatAmount(volume)}</p>
			</div>

			<div>
				<p className="text-muted text-xs">Liquidity</p>
				<p className="mt-2 text-lg font-medium">{formatAmount(liquidity)}</p>
			</div>

			<div>
				<p className="text-muted text-xs">Market status</p>

				<p
					className={`mt-2 text-lg font-medium ${
						config?.className ?? "text-muted"
					}`}
				>
					{config?.label ?? "—"}
				</p>
			</div>
		</div>
	);
};

export default MarketStats;
