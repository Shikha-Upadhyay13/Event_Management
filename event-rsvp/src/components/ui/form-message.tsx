"use client";

import { useEffect, useState } from "react";

export function FormMessage({
  message,
  tone = "success",
}: {
  message: string | null;
  tone?: "success" | "error";
}) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    setVisible(Boolean(message));
    if (!message) return;
    const timer = setTimeout(() => setVisible(false), 2800);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message || !visible) return null;

  return (
    <p
      role="status"
      className={`rounded-md px-3 py-2 text-sm transition-opacity ${
        tone === "error"
          ? "bg-red-50 text-red-800"
          : "bg-[var(--surface-muted)] text-[var(--accent)]"
      }`}
    >
      {message}
    </p>
  );
}
