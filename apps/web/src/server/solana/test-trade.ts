import { getExecutedTradeDetails } from "./trade";

const signature =
  "64acKzmvh4XsvJ2KtRhVypSbmTY6AXdY5rCkz2BTNnSz6NRrVEeegoUjhCS1NSnTSdBHhGgwtmkRmDZV5w8i5Drk";
const walletAddress = "7oNpUKSWqieyir85eEbSNXsdyarZmzbw2vmaUepYERFe";

const main = async () => {
  await getExecutedTradeDetails(signature, walletAddress);
};

main().catch(console.error);
