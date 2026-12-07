import type { TPhixState } from "./state";

export const shouldContinue = (state: TPhixState) => {
	const { mode } = state;

	if (mode === "vision") {
		return "vision";
	}

	if (mode === "resolution") {
		return "resolution";
	}

	return "analysis";
};
