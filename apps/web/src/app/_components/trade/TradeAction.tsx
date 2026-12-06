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
		<div className="mt-6 flex flex-col gap-3">
			<button
				aria-busy={isPending}
				className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
				disabled={disabled || isPending}
				onClick={onClick}
				type="button"
			>
				{isPending && <FiLoader className="animate-spin" size={16} />}

				{isPending ? "Processing transaction..." : label}
			</button>

			{error && (
				<div
					className="rounded-lg border border-red-500/20 bg-red-500/5 p-3"
					role="alert"
				>
					<p className="text-xs wrap-break-word text-red-400">{error}</p>
				</div>
			)}

			{signature && !error && (
				<div
					className="flex flex-col gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3"
					role="status"
				>
					<div className="flex items-center gap-2 text-emerald-400">
						<FiCheckCircle size={16} />

						<p className="text-sm font-medium">Trade confirmed successfully</p>
					</div>

					<Link
						className="flex w-fit items-center gap-1.5 text-xs text-emerald-400 hover:underline"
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
