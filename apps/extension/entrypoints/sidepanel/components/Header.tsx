const Header = () => (
  <header className="border-line -mx-4 -mt-4 flex flex-col border-b">
    <div className="flex h-14 items-stretch justify-between">
      <h1 className="bg-live font-display clip-slant flex items-center pr-8 pl-4 text-2xl leading-none font-normal text-white uppercase">
        Clutch
      </h1>

      <span
        aria-label="On air"
        className="flex items-center gap-1.5 pr-4 text-sm font-bold tracking-[0.12em] text-white uppercase"
        role="img"
      >
        <span className="bg-live size-2.5 rounded-full motion-safe:animate-pulse" />
        <span aria-hidden="true">On air</span>
      </span>
    </div>

    <p className="bg-accent text-page px-4 py-1 text-xs font-bold tracking-[0.2em] uppercase">
      Predict what happens next.
    </p>
  </header>
);

export default Header;
