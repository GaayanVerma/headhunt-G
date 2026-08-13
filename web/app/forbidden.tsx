import { EmptyState } from "@/components/ui/EmptyState";

export default function Forbidden() {
  return (
    <EmptyState
      mark="403"
      title="You don't have access to this"
      body="Your role doesn't include this permission. If you think that's wrong, ask an owner or your HeadHunt contact."
      actionHref="/roles"
      actionLabel="Back to roles"
    />
  );
}
