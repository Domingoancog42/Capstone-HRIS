import React from 'react';
import RequestPage from '../Modules/request/RequestPage';

export default function LeaveRequestPage({ user }) {
  return <RequestPage forceSelfService user={user} />;
}
