import React from 'react';
import PayrollPage from './PayrollPage';

export default function PayrollHistoryPage(props) {
  return <PayrollPage {...props} showCreateButton={false} />;
}
