"use client";

import { Check } from "lucide-react";

export type WorkflowStep = 1 | 2 | 3 | 4;

interface StepperProps {
  currentStep: WorkflowStep;
  maxUnlockedStep: WorkflowStep;
  onSelectStep: (step: WorkflowStep) => void;
}

const STEPS: { id: WorkflowStep; label: string }[] = [
  { id: 1, label: "Message" },
  { id: 2, label: "Review" },
  { id: 3, label: "Your brief" },
  { id: 4, label: "Add client reply" },
];

export function Stepper({
  currentStep,
  maxUnlockedStep,
  onSelectStep,
}: StepperProps) {
  return (
    <nav className="route" aria-label="BriefReady workflow steps">
      <ol>
        {STEPS.map(({ id, label }) => (
          <li
            key={id}
            className={
              id === currentStep ? "active" : id < currentStep ? "done" : ""
            }
          >
            <button
              type="button"
              disabled={id > maxUnlockedStep}
              aria-current={id === currentStep ? "step" : undefined}
              aria-label={label}
              onClick={() => onSelectStep(id)}
            >
              <span>{id < currentStep ? <Check size={14} /> : id}</span>
              {id === 4 ? "Reply" : label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
