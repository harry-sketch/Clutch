import { AnchorProvider, Wallet } from "@anchor-lang/core";
import { PmAmmClient } from "@pm-amm/sdk";

import { connection } from "./connection";
import { MOCK_USDC_MINT, PROGRAM_ID } from "./constants";
import { wallet } from "./wallet";

const provider = new AnchorProvider(connection, new Wallet(wallet), {
  commitment: "confirmed",
});

export const pmAmmClient = PmAmmClient.fromProvider(
  provider,
  PROGRAM_ID,
  MOCK_USDC_MINT,
);
