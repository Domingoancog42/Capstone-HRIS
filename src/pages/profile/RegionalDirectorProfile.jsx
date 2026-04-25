import React from 'react';
import RoleProfilePage from './RoleProfilePage';

export default function RegionalDirectorProfile(props) {
  return (
    <RoleProfilePage
      {...props}
      expectedRole="Regional Director"
      roleLabel="Regional Director"
    />
  );
}
