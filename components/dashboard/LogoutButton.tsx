"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      disabled={busy}
      className="inline-flex items-center gap-1.5 rounded-full border border-[#e0e0e0] bg-white px-4 py-1.5 text-caption-apple font-medium text-[#1d1d1f] transition hover:border-[#0066cc]/40 hover:text-[#0066cc] disabled:opacity-50"
    >
      <LogOut className="size-4" />
      Logout
    </button>
  );
}