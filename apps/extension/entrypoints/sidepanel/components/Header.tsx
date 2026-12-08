const Header = () => (
  <header className="flex flex-col gap-2 border-b border-zinc-800 pb-5">
    <div className="flex items-center justify-between">
      <h1 className="flex items-center gap-2 text-3xl font-black tracking-tight text-emerald-400">
        <img alt="" className="size-8" src="/clutch-icon.svg" />
        clutch
      </h1>
    </div>

    <p className="text-[10px] font-medium tracking-[0.2em] text-zinc-200">
      PREDICT WHAT HAPPENS NEXT.
    </p>
  </header>
);

export default Header;
