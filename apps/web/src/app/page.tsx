import InResolutionFeed from "./_components/home/InResolutionFeed";
import LiveMarketsFeed from "./_components/home/LiveMarketsFeed";
import LiveOnYoutubeFeed from "./_components/home/LiveOnYoutubeFeed";
import PastMarketsFeed from "./_components/home/PastMarketsFeed";

export default function HomePage() {
	return (
		<main className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-8 text-white sm:px-6 sm:py-10 lg:px-8">
			<header className="border-live flex flex-col gap-2 border-l-4 pl-4 sm:pl-5">
				<span className="text-muted text-sm font-semibold tracking-[0.2em] uppercase">
					Live prediction markets
				</span>

				<h1 className="font-display text-5xl leading-none uppercase sm:text-6xl">
					Predict what happens next
				</h1>

				<p className="text-soft mt-1 max-w-2xl text-base leading-relaxed">
					AI-generated prediction markets from livestreams happening right now.
					Pick a market, take a side, and trade before the clock runs out.
				</p>
			</header>

			<LiveMarketsFeed />

			<LiveOnYoutubeFeed />

			<InResolutionFeed />

			<PastMarketsFeed />
		</main>
	);
}
