import { api } from './api';

function createEmptyBreakdownItem(label, key, tone = 'neutral') {
  return {
    count: 0,
    key,
    label,
    tone,
  };
}

function createEmptyInsights() {
  return {
    activityFeed: [],
    generatedAt: '',
    organization: {
      metrics: {
        activeEmployees: 0,
        activeUsers: 0,
        approvalRate: 0,
        approvedThisMonth: 0,
        pendingApprovals: 0,
        requestsThisMonth: 0,
        successfulLoginsToday: 0,
        totalEmployees: 0,
        totalRequests: 0,
        totalUsers: 0,
      },
      moduleBreakdown: [],
      recentRequests: [],
      statusBreakdown: [
        createEmptyBreakdownItem('Pending', 'pending', 'pending'),
        createEmptyBreakdownItem('Approved', 'approved', 'approved'),
        createEmptyBreakdownItem('Rejected', 'rejected', 'rejected'),
        createEmptyBreakdownItem('Cancelled', 'cancelled'),
      ],
    },
    personal: {
      divisionEmployeeCount: 0,
      leaveBalances: [],
      metrics: {
        approvalRate: 0,
        approvedCount: 0,
        approvedThisMonth: 0,
        cancelledCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
        requestsThisMonth: 0,
        totalRequests: 0,
      },
      moduleBreakdown: [],
      recentRequests: [],
      statusBreakdown: [
        createEmptyBreakdownItem('Pending', 'pending', 'pending'),
        createEmptyBreakdownItem('Approved', 'approved', 'approved'),
        createEmptyBreakdownItem('Rejected', 'rejected', 'rejected'),
        createEmptyBreakdownItem('Cancelled', 'cancelled'),
      ],
    },
    profile: null,
  };
}

export async function fetchDashboardInsights(user) {
  const response = await api.get('/dashboard-insights.php', {
    params: {
      email: user?.email || '',
      role: user?.role || '',
      user_id: user?.id || '',
    },
  });

  return {
    ...createEmptyInsights(),
    ...(response.data || {}),
    organization: {
      ...createEmptyInsights().organization,
      ...(response.data?.organization || {}),
      metrics: {
        ...createEmptyInsights().organization.metrics,
        ...(response.data?.organization?.metrics || {}),
      },
    },
    personal: {
      ...createEmptyInsights().personal,
      ...(response.data?.personal || {}),
      metrics: {
        ...createEmptyInsights().personal.metrics,
        ...(response.data?.personal?.metrics || {}),
      },
    },
  };
}
