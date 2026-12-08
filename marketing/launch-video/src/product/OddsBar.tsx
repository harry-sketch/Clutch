/**
 * Copy of apps/web/src/app/_components/market/OddsBar.tsx with the CSS
 * transition removed (Remotion animates the prices frame by frame).
 */
interface Props {
	yesPrice: number;
	noPrice: number;
	size?: "md" | "lg";
}

const formatCents = (price: number) => `${Math.round(price * 100)}¢`;

const OddsBar = ({ yesPrice, noPrice, size = "md" }: Props) => {
	const yes = Math.max(0, yesPrice);
	const no = Math.max(0, noPrice);
	const total = yes + no || 1;
	const height = size === "lg" ? "h-12" : "h-11";

	return (
		<div
			className={`grid ${height} font-display w-full text-2xl leading-none text-white tabular-nums`}
			style={{
				gridTemplateColumns: `minmax(max-content, ${(yes / total) * 100}fr) minmax(max-content, ${(no / total) * 100}fr)`,
			}}
		>
			<span className="bg-yes flex items-center px-3">
				YES {formatCents(yes)}
			</span>
			<span className="bg-no flex items-center justify-end px-3">
				NO {formatCents(no)}
			</span>
		</div>
	);
};

export default OddsBar;
