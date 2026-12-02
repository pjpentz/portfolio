import { target } from '@portfolio/demo-engine/react';
import { Check } from '../lucide.tsx';
import { formatModelProgress, type MODEL_PRESENTATION, type ModelInstallJob } from './wizard.ts';

function DotMeter({ value }: { value: 1 | 2 | 3 }) {
  return (
    <span className="onboarding-dots" aria-label={`${value} of 3`}>
      {[1, 2, 3].map(dot => (
        <i className={`onboarding-dot ${dot <= value ? 'onboarding-dot-on' : ''}`} key={dot} />
      ))}
    </span>
  );
}

/**
 * OnboardingModelCard. Cursor targets: `onboarding.install.<name>` on the
 * Install and Cancel button, with the model's name in lower case (`small`).
 */
export function OnboardingModelCard({ model, job }: { model: (typeof MODEL_PRESENTATION)[number]; job?: ModelInstallJob }) {
  const active = job && ['queued', 'downloading', 'verifying', 'installing'].includes(job.phase);
  const downloading = job?.phase === 'downloading';
  const installed = job?.phase === 'installed';
  const percentage = Math.max(0, Math.min(100, Math.round(job?.percentage ?? 0)));
  const button = `onboarding.install.${model.name.toLowerCase()}`;
  return (
    <div className="onboarding-model-card">
      <div className="onboarding-model-row">
        <div className="onboarding-model-copy">
          <div className="onboarding-model-name">
            {model.name}
            <span className="onboarding-model-size">{model.size}</span>
          </div>
          <div className="onboarding-model-detail">
            <span className="onboarding-meter-label">
              Speed <DotMeter value={model.speed} />
            </span>
            <span className="onboarding-meter-label">
              Accuracy <DotMeter value={model.accuracy} />
            </span>
          </div>
        </div>
        {installed ? (
          <span className="onboarding-status-line">
            <Check size={13} /> Installed
          </span>
        ) : downloading ? (
          <span className="onboarding-install" {...target(button, 'pointingHand')}>
            Cancel
          </span>
        ) : active ? (
          <span className="onboarding-caption">
            <span>{formatModelProgress(job)}</span>
          </span>
        ) : (
          <span className="onboarding-install" {...target(button, 'pointingHand')}>
            Install
          </span>
        )}
      </div>
      {active ? (
        <div className="onboarding-install-progress">
          <span className="onboarding-progress" role="progressbar" aria-label={`${model.name} download progress`} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} aria-valuetext={formatModelProgress(job)}>
            <span className="onboarding-progress-fill" style={{ width: `${percentage}%` }} />
          </span>
          <span className="onboarding-progress-label">{percentage}%</span>
        </div>
      ) : null}
    </div>
  );
}
