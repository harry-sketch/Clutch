import { formatTime, type TFactor } from "./MarketAssistant";

interface Props {
	side: "yes" | "no";
	factors: TFactor[];
}

const sourceLabels = {
	chat: "Chat · unverified",
	stream_insights: "Stream insights · unverified",
	video_observation: "Video observation",
};

const sideStyles = {
	yes: {
		title: "Factors supporting YES",
		card: "border-emerald-500/20 bg-emerald-500/5",
		text: "text-emerald-400",
		dot: "bg-emerald-400",
	},
	no: {
		title: "Factors supporting NO",
		card: "border-red-500/20 bg-red-500/5",
		text: "text-red-400",
		dot: "bg-red-400",
	},
};

const MarketFactor = ({ factors, side }: Props) => {
	const styles = sideStyles[side];
	return (
		<div className={`flex flex-col gap-3 rounded-xl border p-4 ${styles.card}`}>
			<h3 className={`text-sm font-semibold ${styles.text}`}>{styles.title}</h3>

			{factors.length === 0 ? (
				<p className="text-xs text-zinc-500">
					No supporting evidence available.
				</p>
			) : (
				<ul className="flex flex-col gap-3">
					{factors.map((factor) => (
						<li className="flex gap-2.5" key={factor.text}>
							<span
								className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
							/>

							<div className="flex min-w-0 flex-col gap-1">
								<p className="text-sm leading-relaxed wrap-break-word text-zinc-300">
									{factor.text}
								</p>

								<p className="text-xs text-zinc-500">
									{sourceLabels[factor.source]}
									{factor.timestamp && ` · ${formatTime(factor.timestamp)}`}
								</p>
							</div>
						</li>
					))}
				</ul>
			)}
		</div>
	);
};

export default MarketFactor;
