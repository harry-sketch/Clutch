import { useEffect, useState } from "react";

export const useDebounce = <T>(value: T, delay: number) => {
  const [debouncedVal, setDebouncedVal] = useState<T>(value);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedVal(value);
    }, delay);

    return () => clearTimeout(timerId);
  }, [delay, value]);

  return debouncedVal;
};
