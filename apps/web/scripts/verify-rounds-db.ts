/**
 * Database checks for automatic rounds against a real Postgres (migrated).
 * Run: `bun scripts/verify-rounds-db.ts` (from apps/web, with .env).
 * Creates a throwaway stream and deletes it (cascade) at the end.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/server/db";
import { chatMessages, markets, streams } from "../src/server/db/schema";
import {
	claimRound,
	extendRoundCheckpoint,
	getLatestRounds,
	getRoundCandidates,
	getStreamRounds,
	isRoundsSchemaReady,
	releaseRoundClaim,
} from "../src/server/modules/rounds/rounds.repository";

const identifier = `verify-rounds-${randomUUID()}`;

const [stream] = await db
	.insert(streams)
	.values({ platform: "youtube", identifier, title: "verify rounds" })
	.returning();

assert.ok(stream);

try {
	assert.equal(await isRoundsSchemaReady(), true);
	console.log("ok   migration 0013 detected");

	const startsAt = new Date();

	// Ten concurrent claims for the same slot: exactly one wins.
	const claims = await Promise.all(
		Array.from({ length: 10 }, () =>
			claimRound({
				streamId: stream.id,
				roundNumber: 1,
				startsAt,
				chainedFromRoundId: null,
			}),
		),
	);
	const winners = claims.filter((claim) => claim !== null);
	assert.equal(winners.length, 1, "one claim per (stream, round)");
	console.log("ok   concurrent claims: 1 of 10 won the slot");

	const round1 = winners[0];
	assert.ok(round1);

	// The round checkpoint only ever moves to the latest market checkpoint.
	const early = new Date(startsAt.getTime() + 600_000);
	const late = new Date(early.getTime() + 3_000);
	await extendRoundCheckpoint(round1.id, late);
	await extendRoundCheckpoint(round1.id, early);

	const latest = (await getLatestRounds([stream.id])).get(stream.id);
	assert.equal(latest?.roundNumber, 1);
	assert.equal(latest?.observeAt?.getTime(), late.getTime());
	console.log("ok   round checkpoint = latest market checkpoint");

	// A restart between a market insert and the round update: the round row
	// has no (or an older) checkpoint, the persisted market decides.
	const roundR = await claimRound({
		streamId: stream.id,
		roundNumber: 99,
		startsAt,
		chainedFromRoundId: null,
	});
	assert.ok(roundR);
	assert.equal(
		(await getLatestRounds([stream.id])).get(stream.id)?.observeAt,
		null,
	);
	const marketObserveAt = new Date(startsAt.getTime() + 620_000);
	await db.insert(markets).values({
		streamId: stream.id,
		question: "verify rounds",
		onChainName: "verify rounds",
		resolutionCriteria: "verify",
		resolutionSource: "verify",
		marketId: "0",
		marketPda: `verify-${randomUUID()}`,
		signature: "verify",
		marketType: "viewer_count",
		expiresAt: new Date(marketObserveAt.getTime() - 60_000),
		observeAt: marketObserveAt,
		roundId: roundR.id,
	});
	assert.equal(
		(await getLatestRounds([stream.id])).get(stream.id)?.observeAt?.getTime(),
		marketObserveAt.getTime(),
	);
	await extendRoundCheckpoint(roundR.id, early);
	assert.equal(
		(await getLatestRounds([stream.id])).get(stream.id)?.observeAt?.getTime(),
		marketObserveAt.getTime(),
	);
	await db.delete(markets).where(eq(markets.roundId, roundR.id));
	await releaseRoundClaim(roundR.id);
	assert.equal(
		(await getLatestRounds([stream.id])).get(stream.id)?.roundNumber,
		1,
	);
	console.log("ok   round checkpoint derived from persisted markets");

	const round2 = await claimRound({
		streamId: stream.id,
		roundNumber: 2,
		startsAt: late,
		chainedFromRoundId: round1.id,
	});
	assert.ok(round2);
	assert.equal(
		(await getLatestRounds([stream.id])).get(stream.id)?.roundNumber,
		2,
	);
	console.log("ok   latest round per stream");

	// Releasing an offline claim frees the slot for a retry.
	await releaseRoundClaim(round2.id);
	assert.equal(
		(await getLatestRounds([stream.id])).get(stream.id)?.roundNumber,
		1,
	);
	assert.ok(
		await claimRound({
			streamId: stream.id,
			roundNumber: 2,
			startsAt: late,
			chainedFromRoundId: round1.id,
		}),
	);
	console.log("ok   released claim can be retried");

	// A stream with no interest signal is never a candidate (startup safety),
	// even though it has rounds and exists in the database.
	const since = new Date(Date.now() - 30 * 60_000);
	assert.equal(
		(await getRoundCandidates(since)).some((c) => c.streamId === stream.id),
		false,
	);

	// Old chat (outside the window) does not count either.
	await db.insert(chatMessages).values({
		streamId: stream.id,
		messageId: "old",
		author: "a",
		message: "old",
		timestamp: new Date().toISOString(),
		createdAt: new Date(Date.now() - 31 * 60_000),
	});
	assert.equal(
		(await getRoundCandidates(since)).some((c) => c.streamId === stream.id),
		false,
	);
	console.log("ok   no recent interest: not a candidate");

	// Chat ingestion counts as interest.
	await db.insert(chatMessages).values({
		streamId: stream.id,
		messageId: "m1",
		author: "a",
		message: "hello",
		timestamp: new Date().toISOString(),
	});
	const candidate = (await getRoundCandidates(since)).find(
		(c) => c.streamId === stream.id,
	);
	assert.ok(candidate);
	assert.equal(candidate.identifier, identifier);
	console.log("ok   chat ingestion is an interest signal");

	const history = await getStreamRounds("youtube", identifier, 10);
	assert.deepEqual(
		history?.rounds.map((round) => round.roundNumber),
		[2, 1],
	);
	console.log("ok   round history read API");
} finally {
	await db.delete(streams).where(eq(streams.id, stream.id));
}

console.log("\nall database checks passed");
process.exit(0);
