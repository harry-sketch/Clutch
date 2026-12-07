import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { claims } from "../../db/schema";

type TCreateClaim = typeof claims.$inferInsert;

export const getClaimBySignature = async (signature: string) => {
  const [result] = await db
    .select()
    .from(claims)
    .where(eq(claims.signature, signature))
    .limit(1);

  return result ?? null;
};

export const createClaim = async (data: TCreateClaim) => {
  const [result] = await db
    .insert(claims)
    .values(data)
    .onConflictDoNothing({ target: [claims.signature] })
    .returning();

  return result ?? getClaimBySignature(data.signature);
};

export const getClaimsByMarket = async (
  walletAddress: string,
  marketId: string,
) => {
  return db
    .select()
    .from(claims)
    .where(
      and(
        eq(claims.walletAddress, walletAddress),
        eq(claims.marketId, marketId),
      ),
    )
    .orderBy(desc(claims.executedAt));
};

export const getClaimsByWallet = async (walletAddress: string) => {
  return await db
    .select()
    .from(claims)
    .where(eq(claims.walletAddress, walletAddress))
    .orderBy(asc(claims.executedAt));
};
