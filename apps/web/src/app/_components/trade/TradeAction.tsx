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
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled || isPending}
        onClick={onClick}
        aria-busy={isPending}
        type="button"
      >
        {isPending && <FiLoader size={16} className="animate-spin" />}

        {isPending ? "Processing transaction..." : label}
      </button>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/20 bg-red-500/5 p-3"
        >
          <p className="wrap-break-word text-xs text-red-400">{error}</p>
        </div>
      )}

      {signature && !error && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3"
        >
          <div className="flex items-center gap-2 text-emerald-400">
            <FiCheckCircle size={16} />

            <p className="text-sm font-medium">Trade confirmed successfully</p>
          </div>

          <Link
            href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-fit items-center gap-1.5 text-xs text-emerald-400 hover:underline"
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
