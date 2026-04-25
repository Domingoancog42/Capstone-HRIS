import React from 'react';
import RoleProfilePage from './RoleProfilePage';

export default function AdminProfile(props) {
  return <RoleProfilePage {...props} expectedRole="Admin" roleLabel="Admin" />;
}
