"use client";

import { useState } from "react";

export default function CopyLinkButton({ href }: { href: string }) {
  const [status, setStatus] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(
        new URL(href, window.location.origin).toString(),
      );
      setStatus("Copied");
    } catch {
      setStatus("Copy failed");
    }
  }

  return (
    <button
      aria-live="polite"
      className="rounded-lg border border-[#e8dce2] px-3 py-2 text-xs font-bold text-[#5b465f] transition hover:border-[#d58e76] hover:bg-[#fff7ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d95739]"
      onClick={copyLink}
      type="button"
    >
      {status || "Copy"}
    </button>
  );
}
