interface Props {
	/** YES share price, 0–1. */
	yesPrice: number;
	/** NO share price, 0–1. */
	noPrice: number;
	size?: "md" | "lg";
}

const formatCents = (price: number) => `${Math.round(price * 100)}¢`;

/**
 * Broadcast split odds bar: one bar, YES segment green / NO segment orange,
 * widths proportional to price.
 */
const OddsBar = ({ yesPrice, noPrice, size = "md" }: Props) => {
	const yes = Math.max(0, yesPrice);
	const no = Math.max(0, noPrice);
	const total = yes + no || 1;

	const height = size === "lg" ? "h-12" : "h-11";

	return (
		<div
			aria-label={`YES ${formatCents(yes)}, NO ${formatCents(no)}`}
			className={`grid ${height} font-display w-full text-2xl leading-none text-white tabular-nums transition-[grid-template-columns] duration-500`}
			role="img"
			style={{
				gridTemplateColumns: `minmax(max-content, ${(yes / total) * 100}fr) minmax(max-content, ${(no / total) * 100}fr)`,
			}}
		>
			<span aria-hidden="true" className="bg-yes flex items-center px-3">
				YES {formatCents(yes)}
			</span>

			<span
				aria-hidden="true"
				className="bg-no flex items-center justify-end px-3"
			>
				NO {formatCents(no)}
			</span>
		</div>
	);
};

export default OddsBar;
