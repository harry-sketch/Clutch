import Link from "next/link";

interface Props {
	resolutionCriteria: string;
	resolutionSource: string;
	resolutionHref: string | null;
}

const ResolutionDetails = ({
	resolutionSource,
	resolutionCriteria,
	resolutionHref,
}: Props) => {
	return (
		<div className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
			<h2 className="text-lg font-semibold">Resolution rules</h2>

			<p className="mt-4 text-sm leading-7 text-zinc-400">
				{resolutionCriteria}
			</p>

			<div className="mt-6 border-t border-zinc-800 pt-5">
				<p className="text-xs text-zinc-500">Resolution source</p>

				<p className="mt-2 text-sm text-emerald-400">{resolutionSource}</p>
			</div>

			{resolutionHref && (
				<Link
					className="mt-6 inline-block rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:bg-zinc-800"
					href={resolutionHref}
				>
					View Resolution Details →
				</Link>
			)}
		</div>
	);
};

export default ResolutionDetails;
