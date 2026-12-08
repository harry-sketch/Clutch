const NAME_COLORS = [
	"#ff6b74",
	"#f5d90a",
	"#86a6ff",
	"#4fd18b",
	"#fb8a4c",
	"#c9d3ec",
];

/** One chat message, Broadcast-styled (no platform chrome). */
export const ChatChip: React.FC<{
	user: string;
	text: string;
	size?: number;
	i?: number;
	highlight?: number;
	style?: React.CSSProperties;
}> = ({ user, text, size = 26, i = 0, highlight = 0, style }) => (
	<div
		style={{
			display: "inline-flex",
			alignItems: "baseline",
			gap: size * 0.4,
			padding: `${size * 0.25}px ${size * 0.5}px`,
			backgroundColor:
				highlight > 0
					? `rgba(245,217,10,${0.15 + highlight * 0.85})`
					: "rgba(20,28,51,0.92)",
			borderLeft: `${size * 0.18}px solid ${NAME_COLORS[i % NAME_COLORS.length]}`,
			fontFamily: '"Barlow Condensed", sans-serif',
			fontSize: size,
			lineHeight: 1.15,
			whiteSpace: "nowrap",
			color: highlight > 0.5 ? "#070b16" : "#fff",
			...style,
		}}
	>
		<span
			style={{
				fontWeight: 700,
				color:
					highlight > 0.5 ? "#070b16" : NAME_COLORS[i % NAME_COLORS.length],
			}}
		>
			{user}
		</span>
		<span style={{ fontWeight: 600 }}>{text}</span>
	</div>
);
