import { EmptyState } from "@/components/ui/EmptyState";

export default function EvaluationNotFound() {
  return (
    <EmptyState
      mark="404"
      title="Evaluation not found"
      body="This evaluation doesn't exist for this role."
      actionHref="/roles"
      actionLabel="Back to roles"
    />
  );
}
