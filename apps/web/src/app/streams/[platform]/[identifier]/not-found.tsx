import { FiVideoOff } from "react-icons/fi";

const NotFound = () => (
	<div className="flex min-h-[calc(100dvh-3.5rem)] flex-col items-center justify-center px-6 text-center">
		<div className="bg-live mb-5 flex size-16 items-center justify-center">
			<FiVideoOff className="size-7 text-white" />
		</div>

		<h1 className="font-display text-2xl leading-tight text-white uppercase">
			Stream not found
		</h1>

		<p className="text-muted mt-2 max-w-sm text-sm leading-relaxed">
			This stream hasn't been indexed by Clutch yet. Predictions will appear
			once the stream is available.
		</p>

		<div className="bg-surface text-muted mt-5 px-4 py-2 text-sm font-bold tracking-[0.14em] uppercase">
			Stream unavailable
		</div>
	</div>
);

export default NotFound;
