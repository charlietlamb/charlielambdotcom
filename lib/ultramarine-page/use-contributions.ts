"use client";

import { useEffect, useState } from "react";
import type { Contributions } from "@/lib/github/contributions";

export function useContributions(): Contributions | null {
  const [data, setData] = useState<Contributions | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/github-heatmap")
      .then((response) => (response.ok ? response.json() : null))
      .then((json: Contributions | null) => {
        if (!cancelled && json) setData(json);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return data;
}
