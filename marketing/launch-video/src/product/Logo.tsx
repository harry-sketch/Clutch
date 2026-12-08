import { DISPLAY } from "../theme";

/** The red slanted CLUTCH block from Navbar/Header, at any size. */
export const LogoBlock: React.FC<{
	size: number;
	style?: React.CSSProperties;
}> = ({ size, style }) => (
	<div
		className="clip-slant bg-live"
		style={{
			fontFamily: DISPLAY,
			fontSize: size,
			lineHeight: 1,
			color: "#fff",
			textTransform: "uppercase",
			padding: `${size * 0.2}px ${size * 0.62}px ${size * 0.16}px ${size * 0.32}px`,
			display: "inline-block",
			...style,
		}}
	>
		Clutch
	</div>
);

export const OnAir: React.FC<{ size: number; pulse?: number }> = ({
	size,
	pulse = 1,
}) => (
	<span
		style={{
			display: "inline-flex",
			alignItems: "center",
			gap: size * 0.4,
			fontFamily: '"Barlow Condensed", sans-serif',
			fontWeight: 700,
			fontSize: size,
			letterSpacing: "0.12em",
			color: "#fff",
			textTransform: "uppercase",
		}}
	>
		<span
			style={{
				width: size * 0.62,
				height: size * 0.62,
				borderRadius: "50%",
				backgroundColor: "#e5232f",
				opacity: 0.35 + 0.65 * pulse,
				boxShadow: `0 0 ${size * 0.6 * pulse}px rgba(229,35,47,0.9)`,
			}}
		/>
		On air
	</span>
);
