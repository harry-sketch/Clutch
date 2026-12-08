import type React from "react";

/**
 * Renders product UI at its real CSS size and scales it up, so the Tailwind
 * classes copied from apps/web and apps/extension keep their proportions.
 */
export const Product: React.FC<{
	scale: number;
	width: number;
	/** CSS height of the content; reserves the scaled height in layout. */
	height?: number;
	origin?: string;
	style?: React.CSSProperties;
	children: React.ReactNode;
}> = ({ scale, width, height, origin = "top left", style, children }) => (
	<div
		style={{
			width: width * scale,
			height: height != null ? height * scale : undefined,
			...style,
		}}
	>
		<div
			className="font-sans font-medium text-white"
			style={{ width, transform: `scale(${scale})`, transformOrigin: origin }}
		>
			{children}
		</div>
	</div>
);

export const Icon = {
	Eye: ({ size = 18 }: { size?: number }) => (
		<svg
			fill="none"
			height={size}
			stroke="currentColor"
			strokeWidth={2.4}
			viewBox="0 0 24 24"
			width={size}
		>
			<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
			<circle cx="12" cy="12" r="3" />
		</svg>
	),
	User: ({ size = 18 }: { size?: number }) => (
		<svg
			fill="none"
			height={size}
			stroke="currentColor"
			strokeWidth={2.4}
			viewBox="0 0 24 24"
			width={size}
		>
			<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
			<circle cx="12" cy="7" r="4" />
		</svg>
	),
	Zap: ({ size = 18 }: { size?: number }) => (
		<svg
			fill="none"
			height={size}
			stroke="currentColor"
			strokeWidth={2.4}
			viewBox="0 0 24 24"
			width={size}
		>
			<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
		</svg>
	),
	Arrow: ({ size = 18 }: { size?: number }) => (
		<svg
			fill="none"
			height={size}
			stroke="currentColor"
			strokeWidth={2.4}
			viewBox="0 0 24 24"
			width={size}
		>
			<line x1="5" x2="19" y1="12" y2="12" />
			<polyline points="12 5 19 12 12 19" />
		</svg>
	),
	Check: ({ size = 18 }: { size?: number }) => (
		<svg
			fill="none"
			height={size}
			stroke="currentColor"
			strokeWidth={3}
			viewBox="0 0 24 24"
			width={size}
		>
			<polyline points="20 6 9 17 4 12" />
		</svg>
	),
	Cursor: ({ size = 40 }: { size?: number }) => (
		<svg height={size} viewBox="0 0 24 24" width={size}>
			<path
				d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.6 L12 13.8 L19 13.8 Z"
				fill="#fff"
				stroke="#070b16"
				strokeLinejoin="round"
				strokeWidth={1.4}
			/>
		</svg>
	),
};
