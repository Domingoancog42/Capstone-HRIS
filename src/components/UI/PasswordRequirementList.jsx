import React from 'react';
import { Check } from 'lucide-react';
import {
  getPasswordPolicyStatus,
} from '../../utils/passwordPolicy';

function PasswordRequirementItem({ label, passed }) {
  return (
    <li className={`password-policy-item${passed ? ' is-pass' : ''}`}>
      <span aria-hidden="true" className="password-policy-marker">
        {passed ? (
          <Check size={14} strokeWidth={2.8} />
        ) : (
          <span className="password-policy-bullet" />
        )}
      </span>
      <span className="password-policy-label">{label}</span>
    </li>
  );
}

export default function PasswordRequirementList({ password = '' }) {
  const policy = getPasswordPolicyStatus(password);

  return (
    <div aria-live="polite" className="password-policy">
      <p className="password-policy-title">Your password must contain:</p>

      <ul className="password-policy-list">
        <PasswordRequirementItem
          label={`At least ${policy.minimumLength} characters`}
          passed={policy.minimumLengthPassed}
        />

        <PasswordRequirementItem
          label={`No more than ${policy.maximumLength} characters`}
          passed={policy.maximumLengthPassed}
        />

        <li className={`password-policy-item${policy.categoryCountPassed ? ' is-pass' : ''}`}>
          <span aria-hidden="true" className="password-policy-marker">
            {policy.categoryCountPassed ? (
              <Check size={14} strokeWidth={2.8} />
            ) : (
              <span className="password-policy-bullet" />
            )}
          </span>

          <div className="password-policy-branch">
            <span className="password-policy-label">
              {`At least ${policy.minimumCategoryCount} of the following:`}
            </span>

            <ul className="password-policy-sublist">
              {policy.categoryChecks.map((item) => (
                <PasswordRequirementItem
                  key={item.key}
                  label={item.label}
                  passed={item.passed}
                />
              ))}
            </ul>
          </div>
        </li>
      </ul>
    </div>
  );
}
