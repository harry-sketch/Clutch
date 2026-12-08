import { RollingNumber } from "../fx/Text";
import { Icon } from "./Product";

/**
 * Static copies of apps/extension/entrypoints/sidepanel/components/*.
 * Platform logos are replaced by a plain LIVE label.
 */

export const PanelHeader: React.FC<{ pulse?: number }> = ({ pulse = 1 }) => (
	<header className="border-line -mx-4 -mt-4 flex flex-col border-b">
		<div className="flex h-14 items-stretch justify-between">
			<h1 className="bg-live font-display clip-slant m-0 flex items-center pr-8 pl-4 text-2xl leading-none font-normal text-white uppercase">
				Clutch
			</h1>
			<span className="flex items-center gap-1.5 pr-4 text-sm font-bold tracking-[0.12em] text-white uppercase">
				<span
					className="bg-live size-2.5 rounded-full"
					style={{ opacity: 0.4 + 0.6 * pulse }}
				/>
				<span>On air</span>
			</span>
		</div>
		<p className="bg-accent text-page m-0 px-4 py-1 text-xs font-bold tracking-[0.2em] uppercase">
			Predict what happens next.
		</p>
	</header>
);

export const PanelStreamCard: React.FC<{
	title: string;
	channel: string;
	viewers: number;
}> = ({ title, channel, viewers }) => (
	<section className="flex flex-col gap-3">
		<div className="flex items-center justify-between">
			<h2 className="border-live font-display m-0 border-l-4 pl-3 text-2xl leading-none font-normal text-white uppercase">
				Current Stream
			</h2>
			<div className="bg-live flex items-center gap-2 px-2.5 py-1">
				<span className="size-2 rounded-full bg-white" />
				<span className="text-xs font-bold tracking-[0.14em] text-white">
					LIVE
				</span>
			</div>
		</div>
		<div className="bg-surface flex flex-col">
			<h3 className="font-display text-page m-0 bg-white px-3 py-2.5 text-xl leading-tight font-normal uppercase">
				{title}
			</h3>
			<div className="flex gap-6 p-4">
				<div className="flex items-center gap-3">
					<div className="bg-surface-2 text-accent flex size-10 shrink-0 items-center justify-center">
						<Icon.User size={20} />
					</div>
					<div className="flex flex-col gap-0.5">
						<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
							Channel
						</span>
						<span className="text-base font-bold text-white">{channel}</span>
					</div>
				</div>
				<div className="flex items-center gap-3">
					<div className="bg-viewers flex size-10 shrink-0 items-center justify-center text-white">
						<Icon.Eye size={20} />
					</div>
					<div className="flex flex-col gap-0.5">
						<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
							Watching now
						</span>
						<span className="font-display text-viewers-ink text-2xl leading-none tabular-nums">
							<RollingNumber color="#86a6ff" size={24} value={viewers} />
						</span>
					</div>
				</div>
			</div>
		</div>
	</section>
);

const LABEL = "text-sm font-bold tracking-[0.14em] text-muted uppercase";

export const PanelInsights: React.FC<{
	reveal: number;
	sentiment: string;
	topics: string[];
	events: string[];
}> = ({ reveal, sentiment, topics, events }) => {
	if (reveal <= 0) {
		return (
			<section className="bg-surface space-y-4 p-4">
				<div className="bg-surface-2 h-4 w-28" />
				<div className="space-y-3">
					<div className="bg-surface-2 h-3 w-full" />
					<div className="bg-surface-2 h-3 w-5/6" />
					<div className="bg-surface-2 h-3 w-3/4" />
				</div>
				<p className="text-muted m-0 text-sm font-bold tracking-[0.14em] uppercase">
					Analyzing livestream...
				</p>
			</section>
		);
	}
	return (
		<section className="border-viewers bg-surface flex flex-col gap-4 border-t-4 p-4">
			<div className="flex items-center justify-between gap-3">
				<span className={LABEL}>Audience Sentiment</span>
				<span className="bg-viewers px-2 py-1 text-xs font-bold tracking-wider text-white uppercase">
					{sentiment}
				</span>
			</div>
			<div className="border-line flex flex-col gap-2 border-t pt-3">
				<span className={LABEL}>Trending Topics</span>
				<div className="flex flex-wrap gap-2">
					{topics.map((topic, i) => (
						<span
							className="border-line-strong bg-surface-2 border px-2 py-1 text-sm font-semibold text-white"
							key={topic}
							style={{ opacity: reveal > 0.2 + i * 0.15 ? 1 : 0 }}
						>
							{topic}
						</span>
					))}
				</div>
			</div>
			<div className="border-line flex flex-col gap-2 border-t pt-3">
				<span className={LABEL}>Detected Events</span>
				{events.map((event, i) => (
					<p
						className="border-accent bg-accent/10 m-0 border-l-4 px-3 py-1.5 text-sm text-white"
						key={event}
						style={{ opacity: reveal > 0.5 + i * 0.2 ? 1 : 0 }}
					>
						{event}
					</p>
				))}
			</div>
		</section>
	);
};

export const PanelMarket: React.FC<{
	question: string;
	closes: string;
	pressed?: "yes" | "no" | null;
}> = ({ question, closes, pressed }) => (
	<section className="flex flex-col gap-4">
		<h2 className="border-live font-display m-0 border-l-4 pl-3 text-2xl leading-none font-normal text-white uppercase">
			Prediction Markets
		</h2>
		<div className="bg-surface flex flex-col">
			<div className="flex items-stretch justify-between">
				<span className="bg-live flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold tracking-[0.12em] text-white uppercase">
					<span className="size-1.5 rounded-full bg-white" />
					active
				</span>
				<span className="text-muted flex items-center px-3 text-xs font-bold tracking-[0.12em] uppercase">
					AI generated
				</span>
			</div>
			<h3 className="font-display text-page m-0 bg-white px-3 py-2.5 text-xl leading-tight font-normal uppercase">
				{question}
			</h3>
			<div className="flex flex-col gap-3 p-3">
				<p className="m-0 flex flex-wrap items-baseline gap-x-2 text-sm">
					<span className="text-muted text-xs font-bold tracking-[0.14em] uppercase">
						Trading closes
					</span>
					<span className="text-accent font-bold tabular-nums">{closes}</span>
				</p>
				<div className="grid grid-cols-2 gap-2">
					<span
						className={`bg-yes font-display text-page flex min-h-12 items-center justify-center border-3 text-xl tracking-wide uppercase ${pressed === "yes" ? "border-accent" : "border-transparent"}`}
					>
						Back Yes
					</span>
					<span
						className={`bg-no font-display flex min-h-12 items-center justify-center border-3 text-xl tracking-wide text-white uppercase ${pressed === "no" ? "border-accent" : "border-transparent"}`}
					>
						Back No
					</span>
				</div>
			</div>
		</div>
	</section>
);
