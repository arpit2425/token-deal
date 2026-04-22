"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import { fetchAllOffers } from "@/lib/program";
import { Offer } from "@/lib/offer";
import { DEMO_OFFERS } from "@/lib/demo";

export function useOffers() {
  const { connection } = useConnection();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAllOffers(connection);
      if (result.length === 0) {
        setOffers(DEMO_OFFERS);
        setIsDemo(true);
      } else {
        setOffers(result.sort((a, b) => a.id.cmp(b.id)));
        setIsDemo(false);
      }
    } catch (e) {
      setOffers(DEMO_OFFERS);
      setIsDemo(true);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [connection]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { offers, loading, error, refresh, isDemo };
}
