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
		card: "border-t-4 border-yes bg-page",
		text: "text-yes-ink",
		dot: "bg-yes",
	},
	no: {
		title: "Factors supporting NO",
		card: "border-t-4 border-no bg-page",
		text: "text-no-ink",
		dot: "bg-no",
	},
};

const MarketFactor = ({ factors, side }: Props) => {
	const styles = sideStyles[side];
	return (
		<div className={`flex flex-col gap-3 p-4 ${styles.card}`}>
			<h3
				className={`text-sm font-bold tracking-[0.14em] uppercase ${styles.text}`}
			>
				{styles.title}
			</h3>

			{factors.length === 0 ? (
				<p className="text-muted text-xs">No supporting evidence available.</p>
			) : (
				<ul className="flex flex-col gap-3">
					{factors.map((factor) => (
						<li className="flex gap-2.5" key={factor.text}>
							<span
								className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`}
							/>

							<div className="flex min-w-0 flex-col gap-1">
								<p className="text-soft text-sm leading-relaxed wrap-break-word">
									{factor.text}
								</p>

								<p className="text-muted text-xs">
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
