import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { visionModel } from "../llm";
import { OBSERVATION_SYSTEM_PROMPT } from "../prompts/vision.prompt";
import { createObservationSchema, type TObservation } from "../schemas";
import type { TPhixState } from "../state";
import { validateObservations } from "../utils";

export const visionNode = async (state: TPhixState) => {
  const { videoBatch, observationMarkets, stream } = state;

  if (!videoBatch) {
    throw new Error("Video batch is required");
  }

  if (observationMarkets.length === 0) {
    return { observations: [] };
  }

  const marketsWithFrames = observationMarkets.map((market) => {
    const eligibleFrames = videoBatch.frames.filter((frame) => {
      const capturedAt = Date.parse(frame.capturedAt);

      return (
        capturedAt >= market.createdAt.getTime() &&
        capturedAt < market.expiresAt.getTime()
      );
    });

    return {
      ...market,
      eligibleFrames,
    };
  });

  const assessableMarkets = marketsWithFrames.filter(
    (market) => market.eligibleFrames.length > 0,
  );

  const unassessableMarkets = marketsWithFrames.filter(
    (market) => market.eligibleFrames.length === 0,
  );

  const unassessableObservations: TObservation[] = unassessableMarkets.map(
    (market) => ({
      marketId: market.id,
      status: "not_assessable",
      eventAt: null,
      frameRefs: [],
      evidence: "No eligible video frames available.",
      reasoning: "The market criteria cannot be evaluated.",
      uncertainty: "Missing visual coverage.",
    }),
  );

  if (assessableMarkets.length === 0) {
    return {
      observations: unassessableObservations,
    };
  }

  const eligibleFrameIndexes = new Set(
    assessableMarkets.flatMap((market) =>
      market.eligibleFrames.map((frame) => frame.index),
    ),
  );

  const uniqueFrames = videoBatch.frames.filter((frame) =>
    eligibleFrameIndexes.has(frame.index),
  );

  const context = {
    stream,
    windowStart: videoBatch.windowStart,
    windowEnd: videoBatch.windowEnd,
    expectedFrames: videoBatch.expectedFrames,
    availableFrames: videoBatch.frames.length,
    gaps: videoBatch.gaps,

    markets: assessableMarkets.map(({ eligibleFrames, ...market }) => ({
      ...market,
      eligibleFrameIndexes: eligibleFrames.map((frame) => frame.index),
    })),
  };

  const humanMessage = new HumanMessage({
    content: [
      {
        type: "text",
        text: JSON.stringify(context),
      },
      ...uniqueFrames.flatMap((frame) => [
        {
          type: "text" as const,
          text: `Frame index: ${frame.index}, Captured at: ${frame.capturedAt}`,
        },
        {
          type: "image_url" as const,
          image_url: {
            url: frame.dataUrl,
          },
        },
      ]),
    ],
  });

  const structuredModel = visionModel.withStructuredOutput(
    createObservationSchema,
  );

  const response = await structuredModel.invoke([
    new SystemMessage(OBSERVATION_SYSTEM_PROMPT),
    humanMessage,
  ]);

  const observations = validateObservations(
    [...unassessableObservations, ...response.observations],
    observationMarkets,
    videoBatch.frames,
  );

  return {
    observations,
  };
};
