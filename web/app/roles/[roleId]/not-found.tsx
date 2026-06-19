import { EmptyState } from "@/components/ui/EmptyState";

export default function RoleNotFound() {
  return (
    <EmptyState
      mark="404"
      title="Role not found"
      body="This role doesn't exist or may have been removed."
      actionHref="/roles"
      actionLabel="Back to roles"
    />
  );
}
