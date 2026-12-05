import { FiVideoOff } from "react-icons/fi";

const NotFound = () => (
  <div className="flex min-h-[calc(100dvh-64px)] flex-col items-center justify-center px-6 text-center">
    <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">
      <FiVideoOff className="size-7 text-emerald-400" />
    </div>

    <h1 className="text-xl font-semibold text-zinc-100">Stream not found</h1>

    <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">
      This stream hasn't been indexed by Phix yet. Predictions will appear once
      the stream is available.
    </p>

    <div className="mt-5 rounded-full border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-400">
      Stream unavailable
    </div>
  </div>
);

export default NotFound;
