import React from 'react';
import AdminModulePageLayout from '../shared/AdminModulePageLayout';

export default function LeaveMonetization({ user }) {
  return (
    <AdminModulePageLayout
      copy="Manage leave conversion requests, monetization summaries, and supporting payroll coordination."
      kicker="Leave Monetization"
      moduleLabel="Leave Monetization"
      statusCopy="Leave monetization is ready for request review, calculations, and release tracking."
      title="Leave monetization tracking"
      user={user}
    />
  );
}
