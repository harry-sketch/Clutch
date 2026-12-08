import { FiMonitor } from "react-icons/fi";

const PhixPageDetected = () => (
  <section className="border-accent bg-surface flex h-screen flex-col items-center justify-center gap-4 border-t-4 px-5 py-10 text-center">
    <div className="bg-accent flex size-16 items-center justify-center">
      <FiMonitor className="text-page size-7" />
    </div>

    <div className="flex flex-col gap-2">
      <h2 className="font-display text-2xl leading-tight font-normal text-white uppercase">
        You're already on Clutch
      </h2>

      <p className="text-soft text-sm leading-relaxed">
        Explore predictions, connect your wallet and trade directly from the web
        app.
      </p>
    </div>
  </section>
);

export default PhixPageDetected;
