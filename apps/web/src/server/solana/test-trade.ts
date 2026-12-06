import { getExecutedTradeDetails } from "./trade";

const signature =
	"64acKzmvh4XsvJ2KtRhVypSbmTY6AXdY5rCkz2BTNnSz6NRrVEeegoUjhCS1NSnTSdBHhGgwtmkRmDZV5w8i5Drk";
const walletAddress = "7oNpUKSWqieyir85eEbSNXsdyarZmzbw2vmaUepYERFe";

const main = async () => {
	const result = await getExecutedTradeDetails(signature, walletAddress);

	console.dir(result, { depth: null });
};

main().catch(console.error);
