export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startResolutionScheduler } =
      await import("./server/modules/market/resolution.scheduler");

    startResolutionScheduler();
  }
}
