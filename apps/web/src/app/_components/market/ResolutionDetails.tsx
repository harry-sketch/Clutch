const ResolutionDetails = () => {
	return (
		<div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
			<h2 className="text-lg font-semibold">Resolution rules</h2>

			<p className="mt-4 text-sm leading-7 text-zinc-400">
				This market resolves to YES if the player wins the specified match
				before the market expires. Otherwise, it resolves to NO, subject to the
				resolution criteria.
			</p>

			<div className="mt-6 border-t border-zinc-800 pt-5">
				<p className="text-xs text-zinc-500">Resolution source</p>

				<p className="mt-2 text-sm text-emerald-400">
					Official livestream recording
				</p>
			</div>
		</div>
	);
};

export default ResolutionDetails;
