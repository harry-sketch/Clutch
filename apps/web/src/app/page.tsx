import LiveMarketsFeed from "./_components/home/LiveMarketsFeed";

export default function HomePage() {
	return (
		<main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 text-zinc-100 sm:px-6 lg:px-8">
			<header className="flex flex-col gap-2">
				<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
					Predict what happens next
				</h1>

				<p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
					AI-generated prediction markets from livestreams happening right now.
					Pick a market, take a side, and trade before the clock runs out.
				</p>
			</header>

			<LiveMarketsFeed />
		</main>
	);
}
