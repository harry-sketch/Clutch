"use client";

import { parseYoutubeVideoId, youtubeStreamPath } from "@web/lib/youtube";
import { api } from "@web/trpc/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { FiArrowRight, FiLink, FiRadio, FiUsers } from "react-icons/fi";

const SKELETON_KEYS = ["a", "b", "c", "d", "e", "f"];

const viewerFormat = new Intl.NumberFormat("en-US", {
	notation: "compact",
	maximumFractionDigits: 1,
});

const PasteStreamUrl = () => {
	const router = useRouter();
	const inputId = useId();
	const errorId = useId();
	const [value, setValue] = useState("");
	const [error, setError] = useState<string | null>(null);

	const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();

		const videoId = parseYoutubeVideoId(value);

		if (!videoId) {
			setError(
				"Paste a YouTube video link, like youtube.com/watch?v=… or youtube.com/live/…",
			);
			return;
		}

		setError(null);
		router.push(youtubeStreamPath(videoId));
	};

	return (
		<form className="flex flex-col gap-2" noValidate onSubmit={onSubmit}>
			<label
				className="text-muted text-sm font-semibold tracking-[0.12em] uppercase"
				htmlFor={inputId}
			>
				Or paste a YouTube live URL
			</label>

			<div className="flex flex-col gap-2 sm:flex-row">
				<div className="bg-surface border-line-strong focus-within:border-accent flex min-h-12 flex-1 items-center gap-2 border px-3">
					<FiLink aria-hidden="true" className="text-muted shrink-0" />
					<input
						aria-describedby={error ? errorId : undefined}
						aria-invalid={error ? true : undefined}
						autoComplete="off"
						className="placeholder:text-muted min-w-0 flex-1 bg-transparent py-2 text-base text-white outline-none"
						id={inputId}
						inputMode="url"
						onChange={(event) => {
							setValue(event.target.value);
							if (error) setError(null);
						}}
						placeholder="https://www.youtube.com/watch?v=…"
						spellCheck={false}
						type="text"
						value={value}
					/>
				</div>

				<button
					className="bg-accent text-page flex min-h-12 cursor-pointer items-center justify-center gap-2 px-5 text-sm font-bold tracking-[0.12em] uppercase transition-colors hover:bg-white"
					type="submit"
				>
					Open stream
					<FiArrowRight aria-hidden="true" />
				</button>
			</div>

			{error && (
				<p className="text-live-ink text-sm" id={errorId} role="alert">
					{error}
				</p>
			)}
		</form>
	);
};

const LiveOnYoutubeFeed = () => {
	const { data, isLoading, isError } = api.discover.liveYoutube.useQuery(
		undefined,
		{
			// The server caches for 30 minutes; refetching often buys nothing.
			staleTime: 5 * 60 * 1000,
			refetchOnWindowFocus: false,
			retry: 1,
		},
	);

	const streams = data?.streams ?? [];
	const showGrid = isLoading || streams.length > 0;

	return (
		<section className="flex scroll-mt-20 flex-col gap-5" id="live-on-youtube">
			<div className="border-line flex flex-wrap items-center justify-between gap-3 border-b pb-3">
				<div className="flex items-center gap-3">
					<FiRadio aria-hidden="true" className="text-live size-5" />

					<h2 className="font-display text-2xl leading-none uppercase sm:text-3xl">
						Live on YouTube
					</h2>
				</div>

				<span className="text-muted text-sm font-semibold tracking-[0.12em] uppercase">
					Pick a stream · start markets
				</span>
			</div>

			<p className="text-soft max-w-3xl text-base leading-relaxed">
				No extension needed. Open any live stream, press{" "}
				<span className="text-accent font-bold uppercase">Start markets</span>,
				and Clutch creates prediction markets on it every 10 minutes.
			</p>

			{showGrid ? (
				<ul className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{isLoading
						? SKELETON_KEYS.map((key) => (
								<li className="flex flex-col" key={key}>
									<div className="bg-surface aspect-video animate-pulse" />
									<div className="bg-line mt-2 h-12 animate-pulse" />
								</li>
							))
						: streams.map((stream) => (
								<li key={stream.videoId}>
									<Link
										className="group flex h-full flex-col"
										href={youtubeStreamPath(stream.videoId)}
									>
										<div className="relative aspect-video overflow-hidden bg-black">
											{/* biome-ignore lint/performance/noImgElement: remote YouTube thumbnails, no image optimizer configured */}
											<img
												alt=""
												className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
												loading="lazy"
												src={stream.thumbnailUrl}
											/>

											<span className="bg-live absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 text-xs font-bold tracking-[0.14em] text-white uppercase">
												<span className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" />
												Live
												<span className="flex items-center gap-1 tabular-nums">
													<FiUsers aria-hidden="true" size={11} />
													{viewerFormat.format(stream.viewers)}
												</span>
											</span>

											{stream.openMarkets > 0 && (
												<span className="bg-accent text-page absolute right-2 bottom-2 px-2 py-0.5 text-xs font-bold tracking-[0.12em] uppercase">
													{stream.openMarkets} market
													{stream.openMarkets === 1 ? "" : "s"} live
												</span>
											)}
										</div>

										<div className="bg-surface group-hover:bg-surface-2 flex flex-1 flex-col gap-1 px-3 py-2.5 transition-colors">
											<span className="text-muted flex items-center justify-between gap-2 text-xs font-bold tracking-[0.12em] uppercase">
												<span className="truncate">{stream.channelName}</span>
												{stream.category && (
													<span className="shrink-0">{stream.category}</span>
												)}
											</span>

											<h3 className="line-clamp-2 text-base leading-snug font-semibold text-white">
												{stream.title}
											</h3>

											<span className="text-accent mt-auto flex items-center gap-1.5 pt-1 text-sm font-bold tracking-[0.12em] uppercase">
												{stream.openMarkets > 0 ? "Trade now" : "Start markets"}
												<FiArrowRight
													aria-hidden="true"
													className="transition-transform group-hover:translate-x-0.5"
												/>
											</span>
										</div>
									</Link>
								</li>
							))}
				</ul>
			) : (
				<div className="bg-surface flex flex-col gap-1 px-5 py-6">
					<h3 className="font-display text-xl leading-tight text-white uppercase">
						{isError || data?.unavailable
							? "Stream discovery is taking a break"
							: data?.enabled === false
								? "Paste a live stream to get started"
								: "No big live streams found right now"}
					</h3>

					<p className="text-muted text-sm leading-relaxed">
						Paste the link of any YouTube live stream below — it works just the
						same.
					</p>
				</div>
			)}

			<PasteStreamUrl />
		</section>
	);
};

export default LiveOnYoutubeFeed;
