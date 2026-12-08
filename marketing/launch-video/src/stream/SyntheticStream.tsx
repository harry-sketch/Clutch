import { AbsoluteFill, random } from "remotion";

/**
 * Abstract, synthetic "live stream" pictures. No real footage, faces or
 * platform branding. `t` is the stream's own clock in frames, so a scene can
 * freeze it (checkpoint capture) by holding `t` still.
 */
export type StreamKind = "arena" | "racer" | "stage" | "desk" | "orbit";

const Arena: React.FC<{ t: number; seed: string }> = ({ t, seed }) => {
	const players = Array.from({ length: 10 }, (_, i) => {
		const ax = random(`${seed}-ax-${i}`) * 0.6 + 0.2;
		const ay = random(`${seed}-ay-${i}`) * 0.6 + 0.2;
		const fx = 0.02 + random(`${seed}-fx-${i}`) * 0.04;
		const fy = 0.02 + random(`${seed}-fy-${i}`) * 0.05;
		return {
			x: ax + Math.sin(t * fx + i) * 0.16,
			y: ay + Math.cos(t * fy + i * 2) * 0.18,
			team: i % 2,
		};
	});
	const ball = {
		x: 0.5 + Math.sin(t * 0.07) * 0.3,
		y: 0.5 + Math.sin(t * 0.11 + 1) * 0.28,
	};
	return (
		<AbsoluteFill
			style={{
				background:
					"linear-gradient(160deg, #0d3b2e 0%, #0a5a3c 50%, #0b3d2b 100%)",
			}}
		>
			<AbsoluteFill
				style={{
					backgroundImage:
						"repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0 8%, transparent 8% 16%)",
				}}
			/>
			<svg
				height="100%"
				preserveAspectRatio="none"
				style={{ position: "absolute", inset: 0 }}
				viewBox="0 0 100 100"
				width="100%"
			>
				<g
					fill="none"
					stroke="rgba(255,255,255,0.45)"
					strokeWidth="0.4"
					vectorEffect="non-scaling-stroke"
				>
					<rect height="88" width="94" x="3" y="6" />
					<line x1="50" x2="50" y1="6" y2="94" />
					<circle cx="50" cy="50" r="10" />
					<rect height="36" width="14" x="3" y="32" />
					<rect height="36" width="14" x="83" y="32" />
				</g>
			</svg>
			{players.map((p, i) => (
				<div
					key={i}
					style={{
						position: "absolute",
						left: `${p.x * 100}%`,
						top: `${p.y * 100}%`,
						width: "3.2%",
						aspectRatio: "1",
						borderRadius: "50%",
						transform: "translate(-50%,-50%)",
						background: p.team ? "#f5d90a" : "#e5232f",
						border: "2px solid rgba(0,0,0,0.4)",
						boxShadow: "0 4px 10px rgba(0,0,0,0.4)",
					}}
				/>
			))}
			<div
				style={{
					position: "absolute",
					left: `${ball.x * 100}%`,
					top: `${ball.y * 100}%`,
					width: "1.6%",
					aspectRatio: "1",
					borderRadius: "50%",
					background: "#fff",
					transform: "translate(-50%,-50%)",
					boxShadow: "0 0 12px rgba(255,255,255,0.8)",
				}}
			/>
		</AbsoluteFill>
	);
};

const Racer: React.FC<{ t: number; seed: string }> = ({ t, seed }) => (
	<AbsoluteFill
		style={{
			background:
				"linear-gradient(180deg, #1a0b3d 0%, #6a1b6e 38%, #f26b3a 50%, #14112a 50.2%, #0b0a18 100%)",
		}}
	>
		<svg
			height="100%"
			preserveAspectRatio="none"
			style={{ position: "absolute", inset: 0 }}
			viewBox="0 0 100 100"
			width="100%"
		>
			<polygon fill="#22203a" points="47,50 53,50 100,100 0,100" />
			{Array.from({ length: 8 }, (_, i) => {
				const z = ((i / 8 + t * 0.03) % 1) ** 2;
				const y = 50 + z * 50;
				const h = 1 + z * 8;
				return (
					<rect
						fill="#f5d90a"
						height={h}
						key={i}
						width={0.4 + z * 2.4}
						x={50 - (0.2 + z * 1.2)}
						y={y}
					/>
				);
			})}
			{Array.from({ length: 10 }, (_, i) => {
				const z = ((i / 10 + t * 0.03 + random(`${seed}-p`)) % 1) ** 2;
				const y = 50 + z * 50;
				return (
					<g key={i}>
						<rect
							fill="#e5232f"
							height={z * 10}
							width={z * 1.6}
							x={47 - z * 47}
							y={y - z * 10}
						/>
						<rect
							fill="#2f5bd3"
							height={z * 10}
							width={z * 1.6}
							x={53 + z * 47 - z * 1.6}
							y={y - z * 10}
						/>
					</g>
				);
			})}
			<g transform={`translate(${50 + Math.sin(t * 0.08) * 6} 84)`}>
				<polygon fill="#0a0a12" points="-9,8 9,8 7,0 4,-5 -4,-5 -7,0" />
				<rect fill="#e5232f" height="2" width="5" x="-8" y="3" />
				<rect fill="#e5232f" height="2" width="5" x="3" y="3" />
			</g>
		</svg>
	</AbsoluteFill>
);

const Stage: React.FC<{ t: number; seed: string }> = ({ t, seed }) => (
	<AbsoluteFill
		style={{
			background:
				"radial-gradient(ellipse at 50% 20%, #2a1450 0%, #0b0716 70%)",
		}}
	>
		{[0, 1, 2, 3].map((i) => (
			<div
				key={i}
				style={{
					position: "absolute",
					top: "-10%",
					left: `${15 + i * 23}%`,
					width: "18%",
					height: "120%",
					transformOrigin: "50% 0%",
					transform: `rotate(${Math.sin(t * 0.05 + i * 1.7) * 28}deg)`,
					background: `linear-gradient(180deg, ${["rgba(245,217,10,0.55)", "rgba(229,35,47,0.5)", "rgba(134,166,255,0.5)", "rgba(79,209,139,0.45)"][i]}, transparent 75%)`,
					clipPath: "polygon(45% 0, 55% 0, 100% 100%, 0 100%)",
					mixBlendMode: "screen",
				}}
			/>
		))}
		<div
			style={{
				position: "absolute",
				left: "8%",
				right: "8%",
				bottom: "18%",
				height: "30%",
				display: "flex",
				alignItems: "flex-end",
				gap: "1%",
			}}
		>
			{Array.from({ length: 24 }, (_, i) => {
				const h =
					20 +
					80 *
						Math.abs(Math.sin(t * 0.2 + i * 0.7 + random(`${seed}-${i}`) * 3));
				return (
					<div
						key={i}
						style={{
							flex: 1,
							height: `${h}%`,
							background: "linear-gradient(0deg, #e5232f, #f5d90a)",
						}}
					/>
				);
			})}
		</div>
		<div
			style={{
				position: "absolute",
				left: 0,
				right: 0,
				bottom: 0,
				height: "20%",
				display: "flex",
				alignItems: "flex-end",
			}}
		>
			{Array.from({ length: 18 }, (_, i) => (
				<div
					key={i}
					style={{
						flex: 1,
						height: `${70 + Math.sin(t * 0.3 + i) * 14}%`,
						background: "#05030b",
						borderRadius: "50% 50% 0 0",
						marginLeft: "-1%",
					}}
				/>
			))}
		</div>
	</AbsoluteFill>
);

const Desk: React.FC<{ t: number }> = ({ t }) => (
	<AbsoluteFill
		style={{
			background:
				"linear-gradient(135deg, #10204a 0%, #2f5bd3 45%, #7a2ad3 100%)",
		}}
	>
		{[0, 1, 2].map((i) => (
			<div
				key={i}
				style={{
					position: "absolute",
					top: `${12 + i * 6}%`,
					left: `${8 + i * 30}%`,
					width: "22%",
					height: "40%",
					border: "3px solid rgba(255,255,255,0.18)",
					background: `rgba(255,255,255,${0.04 + 0.03 * Math.sin(t * 0.1 + i)})`,
				}}
			/>
		))}
		<div
			style={{
				position: "absolute",
				left: "50%",
				bottom: 0,
				transform: `translateX(-50%) translateY(${Math.sin(t * 0.09) * 1.2}%)`,
				width: "44%",
				height: "70%",
			}}
		>
			<div
				style={{
					position: "absolute",
					left: "31%",
					top: "4%",
					width: "38%",
					aspectRatio: "1",
					borderRadius: "50%",
					background: "#070b16",
				}}
			/>
			<div
				style={{
					position: "absolute",
					left: "26%",
					top: "0%",
					width: "48%",
					height: "30%",
					border: "8px solid #070b16",
					borderBottom: "none",
					borderRadius: "50% 50% 0 0",
				}}
			/>
			<div
				style={{
					position: "absolute",
					left: 0,
					right: 0,
					bottom: 0,
					height: "52%",
					background: "#070b16",
					borderRadius: "40% 40% 0 0",
				}}
			/>
		</div>
		<div
			style={{
				position: "absolute",
				left: 0,
				right: 0,
				bottom: 0,
				height: "12%",
				background: "#0a0f1f",
			}}
		/>
	</AbsoluteFill>
);

const Orbit: React.FC<{ t: number; seed: string }> = ({ t, seed }) => (
	<AbsoluteFill
		style={{
			background: "radial-gradient(circle at 70% 30%, #1e2742 0%, #04060d 70%)",
		}}
	>
		{Array.from({ length: 40 }, (_, i) => (
			<div
				key={i}
				style={{
					position: "absolute",
					left: `${(random(`${seed}-sx-${i}`) * 100 - t * (0.2 + random(`${seed}-sv-${i}`) * 0.8) + 200) % 100}%`,
					top: `${random(`${seed}-sy-${i}`) * 100}%`,
					width: 3,
					height: 3,
					background: "#fff",
					opacity: 0.4 + random(`${seed}-so-${i}`) * 0.6,
				}}
			/>
		))}
		{Array.from({ length: 5 }, (_, i) => (
			<div
				key={i}
				style={{
					position: "absolute",
					left: `${((random(`${seed}-ax-${i}`) * 120 - t * 0.6 + 240) % 120) - 10}%`,
					top: `${10 + random(`${seed}-ay-${i}`) * 80}%`,
					width: `${6 + random(`${seed}-as-${i}`) * 10}%`,
					aspectRatio: "1",
					borderRadius: "42% 58% 50% 50%",
					background: "#3a3350",
					border: "3px solid #57507a",
				}}
			/>
		))}
		<svg
			height="100%"
			preserveAspectRatio="none"
			style={{ position: "absolute", inset: 0 }}
			viewBox="0 0 100 100"
			width="100%"
		>
			<g transform={`translate(25 ${50 + Math.sin(t * 0.08) * 14}) rotate(90)`}>
				<polygon fill="#f5d90a" points="0,-6 4,5 0,3 -4,5" />
			</g>
			<rect
				fill="#e5232f"
				height="0.8"
				width={8}
				x={30 + ((t * 2) % 60)}
				y={50 + Math.sin((t - 6) * 0.08) * 14}
			/>
		</svg>
	</AbsoluteFill>
);

export const SyntheticStream: React.FC<{
	kind: StreamKind;
	t: number;
	seed?: string;
}> = ({ kind, t, seed = kind }) => {
	switch (kind) {
		case "arena":
			return <Arena seed={seed} t={t} />;
		case "racer":
			return <Racer seed={seed} t={t} />;
		case "stage":
			return <Stage seed={seed} t={t} />;
		case "desk":
			return <Desk t={t} />;
		default:
			return <Orbit seed={seed} t={t} />;
	}
};
