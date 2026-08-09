"use client";

import { useState, useTransition } from "react";
import { setDecision } from "@/app/actions/setDecision";
import { type DecisionChoice, firstName } from "@/lib/domain/profile";
import { SectionHead } from "./SectionHead";

/**
 * The dark decision panel. One unmistakable call per candidate, persisted
 * optimistically via the `setDecision` server action (reverts on failure).
 */
export function DecisionBar({
  number,
  evaluationId,
  name,
  initial,
}: {
  number: string;
  evaluationId: string;
  name: string;
  initial?: DecisionChoice | null;
}) {
  const [choice, setChoice] = useState<DecisionChoice | null>(initial ?? null);
  const [pending, startTransition] = useTransition();

  function choose(next: DecisionChoice) {
    const previous = choice;
    setChoice(next);
    startTransition(async () => {
      const { success } = await setDecision(evaluationId, next);
      if (!success) setChoice(previous);
    });
  }

  return (
    <section className="profile-section" aria-labelledby="decision-heading">
      <SectionHead number={number} title="Your Decision" />
      <div className="decision-panel">
        <div className="decision-prompt">
          <span className="decision-kicker">Make a call</span>
          <p className="decision-question">Would you interview {firstName(name)}?</p>
        </div>
        <div className="decision-actions">
          <button
            type="button"
            className={`decision-btn decision-btn--yes${choice === "interested" ? " is-selected" : ""}`}
            aria-pressed={choice === "interested"}
            disabled={pending}
            onClick={() => choose("interested")}
          >
            <span aria-hidden="true">✓ </span>Interested in interviewing
          </button>
          <button
            type="button"
            className={`decision-btn decision-btn--no${choice === "not_interested" ? " is-selected" : ""}`}
            aria-pressed={choice === "not_interested"}
            disabled={pending}
            onClick={() => choose("not_interested")}
          >
            Not interested
          </button>
        </div>
      </div>
    </section>
  );
}

export function DecisionReadOnly({
  number,
  name,
  value,
}: {
  number: string;
  name: string;
  value?: DecisionChoice | null;
}) {
  const label =
    value === "interested"
      ? `Interested in interviewing ${firstName(name)}.`
      : value === "not_interested"
        ? `Not interested in interviewing ${firstName(name)}.`
        : `No decision recorded yet for ${firstName(name)}.`;

  return (
    <section className="profile-section" aria-labelledby="decision-heading">
      <SectionHead number={number} title="Decision" />
      <div className="decision-panel">
        <div className="decision-prompt">
          <span className="decision-kicker">HeadHunt&apos;s call</span>
          <p className="decision-question">{label}</p>
        </div>
      </div>
    </section>
  );
}
