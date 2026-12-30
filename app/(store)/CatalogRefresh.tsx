"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CatalogRefresh() {
  const router = useRouter();
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("detara-catalog");
    channel.onmessage = event => {
      if (event.data === "refresh") router.refresh();
    };
    return () => channel.close();
  }, [router]);
  return null;
}
