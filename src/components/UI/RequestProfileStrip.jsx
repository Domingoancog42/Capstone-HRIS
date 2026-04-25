import React from 'react';
import { UserRound } from 'lucide-react';

export default function RequestProfileStrip({ employeeContext }) {
  return (
    <div className="request-profile-strip">
      <div className="request-profile-item">
        <UserRound size={16} strokeWidth={2.1} />
        <span>{employeeContext.fullName}</span>
      </div>
    </div>
  );
}
