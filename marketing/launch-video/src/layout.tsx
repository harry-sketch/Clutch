import { createContext, useContext } from "react";
import { useVideoConfig } from "remotion";

export type Orientation = "landscape" | "vertical";

export const OrientationContext = createContext<Orientation>("landscape");

/** Current canvas size and whether we are rendering the vertical cut. */
export const useLayout = () => {
	const { width, height } = useVideoConfig();
	const orientation = useContext(OrientationContext);
	return { width, height, vertical: orientation === "vertical" };
};
