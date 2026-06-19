"use client";

import { ErrorMessage } from "@/components/ui/ErrorMessage";

export default function RolesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorMessage
      title="Couldn't load roles"
      message="The roles list failed to load. This can happen on a database cold start — try again in a moment."
      onRetry={reset}
    />
  );
}
