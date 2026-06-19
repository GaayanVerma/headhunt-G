"use client";

import { ErrorMessage } from "@/components/ui/ErrorMessage";

export default function RoleDetailError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorMessage
      title="Couldn't load this role"
      message="The role or its candidates failed to load. Try again in a moment."
      onRetry={reset}
    />
  );
}
