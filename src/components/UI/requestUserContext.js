export function buildRequestorContext(user, employeeProfile) {
  return {
    designation: employeeProfile?.designation || user?.role || 'Employee',
    division: employeeProfile?.division || 'Unassigned',
    email: employeeProfile?.email || user?.email || '',
    employeeCode: employeeProfile?.employee_code || '',
    fullName: employeeProfile?.full_name || user?.name || user?.username || 'Employee',
  };
}
