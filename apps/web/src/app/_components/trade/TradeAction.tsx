import Link from "next/link";
import { FiCheckCircle, FiExternalLink, FiLoader } from "react-icons/fi";

interface Props {
	label: string;
	disabled: boolean;
	isPending: boolean;
	error: string | null;
	signature: string | null;
	onClick: () => void;
}

const TradeAction = ({
	disabled,
	isPending,
	onClick,
	error,
	signature,
	label,
}: Props) => {
	return (
		<div className="mt-4 flex flex-col gap-3">
			<button
				aria-busy={isPending}
				className="bg-accent text-page disabled:hover:bg-accent flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 px-4 text-lg font-bold tracking-[0.12em] uppercase transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
				disabled={disabled || isPending}
				onClick={onClick}
				type="button"
			>
				{isPending && <FiLoader className="animate-spin" size={16} />}

				{isPending ? "Processing transaction..." : label}
			</button>

			{error && (
				<div className="border-live bg-live/10 border-l-4 p-3" role="alert">
					<p className="text-live-ink text-sm wrap-break-word">{error}</p>
				</div>
			)}

			{signature && !error && (
				<div
					className="border-yes bg-yes/10 flex flex-col gap-2 border-l-4 p-3"
					role="status"
				>
					<div className="text-yes-ink flex items-center gap-2">
						<FiCheckCircle size={16} />

						<p className="text-sm font-bold tracking-wider uppercase">
							Trade confirmed successfully
						</p>
					</div>

					<Link
						className="hover:text-accent flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-white underline-offset-4 hover:underline"
						href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
						rel="noopener noreferrer"
						target="_blank"
					>
						View transaction
						<FiExternalLink size={12} />
					</Link>
				</div>
			)}
		</div>
	);
};

export default TradeAction;
