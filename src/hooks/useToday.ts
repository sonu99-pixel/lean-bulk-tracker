import { useEffect, useState } from "react";
import { today } from "../lib/dates";

/** Local date string that updates when the day rolls over. */
export function useToday(): string {
  const [t, setT] = useState(today());
  useEffect(() => {
    const id = setInterval(() => {
      const n = today();
      if (n !== t) setT(n);
    }, 30_000);
    const onVis = () => setT(today());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [t]);
  return t;
}
