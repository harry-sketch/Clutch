"use client";

import { useEffect, useState } from "react";
import { FiClock } from "react-icons/fi";

interface Props {
  expiresAt: Date;
  className?: string;
}

const MarketCountdown = ({ expiresAt, className }: Props) => {
  const [now, setNow] = useState<number | null>(null);

  const expiryTime = expiresAt.getTime();

  useEffect(() => {
    setNow(Date.now());

    if (expiryTime <= Date.now()) return;

    const interval = setInterval(() => {
      const currentTime = Date.now();

      setNow(currentTime);

      if (currentTime >= expiryTime) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiryTime]);

  if (now === null) return null;

  const remainingSeconds = Math.max(0, Math.ceil((expiryTime - now) / 1000));

  const isExpired = remainingSeconds === 0;
  const isUrgent = remainingSeconds <= 60;

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  const countdown = `${String(minutes).padStart(2, "0")}:${String(
    seconds,
  ).padStart(2, "0")}`;

  return (
    <div
      className={`flex shrink-0 items-center gap-1.5 text-xs font-medium whitespace-nowrap tabular-nums ${
        isExpired
          ? "text-zinc-500"
          : isUrgent
            ? "text-amber-400"
            : "text-zinc-300"
      } ${className ?? ""}`}
    >
      <FiClock className="shrink-0" size={14} />

      {isExpired ? "Trading closed" : `${countdown} remaining`}
    </div>
  );
};

export default MarketCountdown;
