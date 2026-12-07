import { eq } from "drizzle-orm";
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
