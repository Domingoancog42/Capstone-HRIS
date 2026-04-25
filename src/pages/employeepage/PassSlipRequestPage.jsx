import React from 'react';
import PassSlipsPage from '../Modules/request/PassSlipsPage';

export default function PassSlipRequestPage({ user }) {
  return <PassSlipsPage forceSelfService user={user} />;
}
