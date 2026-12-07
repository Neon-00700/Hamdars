import { Check } from 'lucide-react';
import { toFa } from '@/lib/toFa';

const STEPS = ['انتخاب دروس', 'بررسی و تداخل', 'تأیید نهایی'];

export function SelectionSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <div className="steps" role="list" aria-label="مراحل انتخاب واحد">
      {STEPS.map((step, index) => (
        <div key={step} style={{ display: 'contents' }}>
          {index > 0 && <span className="step-divider" aria-hidden />}
          <div
            role="listitem"
            className={`step${index === current ? ' is-active' : ''}${index < current ? ' is-done' : ''}`}
            aria-current={index === current ? 'step' : undefined}
          >
            <span className="step__index">
              {index < current ? <Check size={12} strokeWidth={3} /> : toFa(index + 1)}
            </span>
            <span>{step}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
