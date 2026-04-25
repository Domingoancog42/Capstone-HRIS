import React from 'react';
import RoleProfilePage from './RoleProfilePage';

export default function EmployeeProfile(props) {
  return <RoleProfilePage {...props} expectedRole="Employee" roleLabel="Employee" />;
}
