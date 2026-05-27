const STEPS = [
  { id: 1, label: 'Details' },
  { id: 2, label: 'Resume' },
  { id: 3, label: 'Links' },
  { id: 4, label: 'Project' },
  { id: 5, label: 'Screening' },
  { id: 6, label: 'Done' },
];

/**
 * StepIndicator
 * @param {number} current  — 1-indexed current step
 */
export default function StepIndicator({ current }) {
  return (
    <div className="step-indicator">
      {STEPS.map((step) => {
        const isDone   = step.id < current;
        const isActive = step.id === current;
        const cls = `step-item ${isDone ? 'done' : ''} ${isActive ? 'active' : ''}`;

        return (
          <div key={step.id} className={cls}>
            <div className="step-circle">
              {isDone ? '✓' : step.id}
            </div>
            <span className="step-label">{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}
