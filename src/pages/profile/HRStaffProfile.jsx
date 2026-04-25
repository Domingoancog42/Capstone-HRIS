import React from 'react';
import RoleProfilePage from './RoleProfilePage';

export default function HRStaffProfile(props) {
  return <RoleProfilePage {...props} expectedRole="HR Staff" roleLabel="HR Staff" />;
}
