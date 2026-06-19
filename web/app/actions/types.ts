/** Result envelope for the candidate ingestion Server Action. */
export type IngestCandidateResult =
  | { success: true; candidateId: string }
  | { success: false; error: string };

/** Result envelope for the role ingestion Server Action. */
export type IngestRoleResult =
  | { success: true; roleId: string }
  | { success: false; error: string };
