"use client";

import { useCallback, useMemo } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { RPC_URL } from "@/lib/constants";

export function Providers({ children }: { children: React.ReactNode }) {
  const wallets = useMemo(() => [], []);

  const onError = useCallback((err: unknown) => {
    const e = err as Record<string, unknown> & { message?: string };
    console.group("[wallet-adapter onError]");
    console.error("error:", err);
    console.error("message:", e?.message);
    console.error(".error:", e?.error);
    console.error(".cause:", e?.cause);
    console.error("own props:", Object.getOwnPropertyNames(err ?? {}));
    try {
      console.error(
        "json:",
        JSON.stringify(err, Object.getOwnPropertyNames(err ?? {}), 2),
      );
    } catch (stringifyErr) {
      console.error("stringify failed:", stringifyErr);
    }
    console.groupEnd();
  }, []);

  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect={false} onError={onError}>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
