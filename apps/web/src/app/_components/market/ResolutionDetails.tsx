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
		<div className="bg-surface flex-1 p-5 sm:p-6">
			<h2 className="font-display text-2xl leading-tight uppercase">
				Resolution rules
			</h2>

			<p className="text-soft mt-4 text-base leading-7">{resolutionCriteria}</p>

			<div className="border-line mt-6 border-t pt-5">
				<p className="text-muted text-sm font-bold tracking-[0.14em] uppercase">
					Resolution source
				</p>

				<p className="mt-2 text-base font-semibold text-white">
					{resolutionSource}
				</p>
			</div>

			{resolutionHref && (
				<Link
					className="border-line-strong hover:bg-line hover:border-accent mt-6 inline-flex min-h-11 items-center border px-4 text-sm font-bold tracking-wider text-white uppercase transition"
					href={resolutionHref}
				>
					View Resolution Details →
				</Link>
			)}
		</div>
	);
};

export default ResolutionDetails;
