/**
 * Database checks for automatic rounds against a real Postgres (migrated).
 * Run: `bun scripts/verify-rounds-db.ts` (from apps/web, with .env).
 * Creates a throwaway stream and deletes it (cascade) at the end.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/server/db";
import { chatMessages, streams } from "../src/server/db/schema";
import {
	claimRound,
	extendRoundCheckpoint,
	getLatestRounds,
	getRoundCandidates,
	getStreamRounds,
	releaseRoundClaim,
} from "../src/server/modules/rounds/rounds.repository";

const identifier = `verify-rounds-${randomUUID()}`;

const [stream] = await db
	.insert(streams)
	.values({ platform: "youtube", identifier, title: "verify rounds" })
	.returning();

assert.ok(stream);

try {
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

	// Chat ingestion counts as interest.
	const since = new Date(Date.now() - 30 * 60_000);
	assert.equal(
		(await getRoundCandidates(since)).some((c) => c.streamId === stream.id),
		false,
	);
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
