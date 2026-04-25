import React from 'react';
import TravelOrdersPage from '../Modules/request/TravelOrdersPage';

export default function TravelOrderRequestPage({ user }) {
  return <TravelOrdersPage forceSelfService user={user} />;
}
