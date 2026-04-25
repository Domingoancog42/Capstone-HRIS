import React from 'react';
import CompTimeOffPage from '../Modules/request/CompTimeOffPage';

export default function CompOffRequestPage({ user }) {
  return <CompTimeOffPage forceSelfService user={user} />;
}
