"use client";

import { LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useActionState } from "react";
import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";

export function LogoutForm() {
  const [message, action, pending] = useActionState(logout, null);
  const queryClient = useQueryClient();

  return (
    <form action={action} onSubmit={() => queryClient.clear()} className="grid justify-items-start gap-2">
      <Button type="submit" variant="ghost" disabled={pending}>
        <LogOut size={16} aria-hidden="true" />
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      {message && <p role="alert" className="text-sm text-red-800">{message}</p>}
    </form>
  );
}
