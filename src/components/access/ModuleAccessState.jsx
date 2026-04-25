import React from 'react';
import { ShieldAlert } from 'lucide-react';

export default function ModuleAccessState({ moduleLabel = 'this module' }) {
  return (
    <section className="module-access-state" role="alert">
      <div className="module-access-state-icon">
        <ShieldAlert size={24} strokeWidth={2.2} />
      </div>

      <div className="module-access-state-copy">
        <p className="dashboard-section-kicker">Access Required</p>
        <h2>You do not have access to {moduleLabel}.</h2>
        <p>
          Contact the admin if you need this module enabled for your account.
        </p>
      </div>
    </section>
  );
}
