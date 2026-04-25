import React from 'react';
import RoleProfilePage from './RoleProfilePage';

export default function ChiefProfile(props) {
  return <RoleProfilePage {...props} expectedRole="Chief" roleLabel="Chief" />;
}
