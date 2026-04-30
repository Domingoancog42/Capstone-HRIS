import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  Database,
  Download,
  FileUp,
  Gauge,
  HardDriveDownload,
  History,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';
import {
  DEFAULT_SYSTEM_SETTINGS,
  normalizeSystemSettings,
  storeSystemSettings,
} from '../../../utils/systemSettings';
import {
  ACTION_LABELS,
  MODULES_BY_CATEGORY,
  PERMISSIONS_UPDATED_EVENT,
} from '../../../utils/permissions';

const settingsCards = [
  {
    description:
      'Control authentication rules, account safeguards, and admin access protections.',
    items: ['Password policy and 2FA options', 'Session timeouts, lockouts, and recovery'],
    path: '/dashboard/settings/security',
    title: 'Security Settings',
  },
  {
    description:
      'Turn the login math captcha on or off without changing the rest of the security rules.',
    items: ['Disable captcha on the login page when needed', 'Save the change for all users'],
    path: '/dashboard/settings/math-captcha',
    title: 'Math Captcha',
  },
  {
    description:
      'Toggle email-based two-factor authentication for all user logins to add an extra layer of protection.',
    items: ['Enable or disable 2FA for all roles', 'Verification code sent to user email on login'],
    path: '/dashboard/settings/two-factor',
    title: '2-Factor Authentication',
  },
  {
    description:
      'Set the maximum number of requests allowed for leave, travel orders, compensatory, and pass slips.',
    items: ['Cap total filings per request type', 'Set to 0 for unlimited requests'],
    path: '/dashboard/settings/request-limits',
    title: 'Request Limits',
  },
  {
    description:
      'Manage backups, restore points, and admin-facing data maintenance tasks.',
    items: ['SQL-only backups with table selection', 'Restore stored or uploaded SQL snapshots'],
    path: '/dashboard/settings/backup-data',
    title: 'Backup & Data',
  },
  {
    description:
      'Review important system activity for access history and operational traceability.',
    items: ['Login monitoring and critical data changes', 'Payroll runs, approvals, and audit trails'],
    path: '/dashboard/settings/audit-logs',
    title: 'Audit Logs',
  },
  {
    description:
      'Maintain the list of office divisions used across personnel records and workflows.',
    items: ['Create and update divisions or units', 'Align employees with the correct division'],
    path: '/dashboard/settings/division',
    title: 'Division',
  },
  {
    description:
      'Configure designation records for roles, position labels, and assignment structures.',
    items: ['Maintain designation names and position titles', 'Support cleaner employee role mapping'],
    path: '/dashboard/settings/designation',
    title: 'Designation',
  },
  {
    description:
      'Create additional role records used for permissions setup and future account structures.',
    items: ['Review current role names', 'Add new roles directly to the system database'],
    path: '/dashboard/settings/roles',
    title: 'Roles',
  },
  {
    description:
      'Define the leave categories available in filing, approval, and balance management.',
    items: ['Manage vacation, sick, and special leave types', 'Prepare leave rules for future workflows'],
    path: '/dashboard/settings/leave-types',
    title: 'Leave Types',
  },
  {
    description:
      'Review the deduction labels recognized across attendance summaries, payroll, and deduction reporting.',
    items: ['Late, undertime, and absent attendance deductions', 'Statutory, loan, and other payroll deductions'],
    path: '/dashboard/settings/deductions',
    title: 'Deductions',
  },
];

const relocatedSettingsCardPaths = new Set([
  '/dashboard/settings/designation',
  '/dashboard/settings/roles',
  '/dashboard/settings/leave-types',
]);

const settingsOverviewCards = settingsCards.filter(
  (card) => !relocatedSettingsCardPaths.has(card.path),
);

const defaultSettingsSectionContext = {
  backLabel: 'Back to Settings',
  backPath: '/dashboard/settings',
  kicker: 'Settings',
};

const settingsSectionContexts = [
  {
    backLabel: 'Back to User Management',
    backPath: '/dashboard/usermanagement',
    kicker: 'User Management',
    matchPath: '/dashboard/settings/roles',
  },
  {
    backLabel: 'Back to Employee Management',
    backPath: '/dashboard/employeemanagement',
    kicker: 'Employee Management',
    matchPath: '/dashboard/settings/designation',
  },
  {
    backLabel: 'Back to Employee Management',
    backPath: '/dashboard/employeemanagement',
    kicker: 'Employee Management',
    matchPath: '/dashboard/settings/leave-types',
  },
];

function getSettingsSectionContext(pathname = '') {
  return (
    settingsSectionContexts.find((context) => pathname.startsWith(context.matchPath)) ??
    defaultSettingsSectionContext
  );
}

function SettingsBackButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const settingsContext = getSettingsSectionContext(location.pathname);

  return (
    <button
      className="settings-card-action"
      onClick={() => navigate(settingsContext.backPath)}
      type="button"
    >
      <ArrowLeft size={16} strokeWidth={2.2} />
      <span>{settingsContext.backLabel}</span>
    </button>
  );
}

const deductionReferenceRows = [
  { category: 'Fixed', group: 'Attendance', name: 'Late' },
  { category: 'Fixed', group: 'Attendance', name: 'Undertime' },
  { category: 'Fixed', group: 'Attendance', name: 'Absent' },
  { category: 'Percent', group: 'Statutory', name: 'GSIS' },
  { category: 'Percent', group: 'Statutory', name: 'PAG-IBIG' },
  { category: 'Fixed', group: 'Statutory', name: 'PAG-IBIG MP2' },
  { category: 'Percent', group: 'Statutory', name: 'PhilHealth' },
  { category: 'Percent', group: 'Statutory', name: 'W-Tax' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS Conso Loan' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS Policy Loan' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS Emergency Loan' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS OUL (1)' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS OUL (2)' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS OUL Loan (1)' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS OUL Loan (2)' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS Housing Loan' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS Educational Loan' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS Compute Loan' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS MPL' },
  { category: 'Fixed', group: 'GSIS Loans', name: 'GSIS GFAL' },
  { category: 'Fixed', group: 'PAG-IBIG Loans', name: 'PAG-IBIG Housing Loan' },
  { category: 'Fixed', group: 'PAG-IBIG Loans', name: 'PAG-IBIG MPL' },
  { category: 'Fixed', group: 'Other', name: 'LBP Salary Loan' },
  { category: 'Fixed', group: 'Other', name: 'COLA Disallowance' },
  { category: 'Fixed', group: 'Other', name: 'Praise Disallowance' },
  { category: 'Fixed', group: 'Other', name: 'ENP Mowel' },
  { category: 'Fixed', group: 'Other', name: 'UCPB Salary Loan' },
  { category: 'Fixed', group: 'Other', name: 'MGBEA - 10' },
];

const authSecurityFields = [
  {
    description: 'Default 64. Allowed range: 6 to 256 characters.',
    id: 'password-max-length',
    key: 'password_max_length',
    max: 256,
    min: 6,
    title: 'Maximum Password Length',
  },
  {
    description: 'Default 90. Set to 0 to disable password expiry entirely.',
    id: 'password-expiry-days',
    key: 'password_expiry_days',
    max: 3650,
    min: 0,
    title: 'Password Expiry (days)',
  },
  {
    description: 'Default 30. Minimum 1. Users are signed out automatically after inactivity.',
    id: 'session-timeout-minutes',
    key: 'session_timeout_minutes',
    max: 1440,
    min: 1,
    title: 'Session Timeout (minutes)',
  },
  {
    description: 'Default 5. Accounts lock after this many consecutive failed logins.',
    id: 'max-login-attempts',
    key: 'max_login_attempts',
    max: 20,
    min: 1,
    title: 'Lockout After Failed Attempts',
  },
  {
    description: 'Default 15. Locked accounts unlock automatically after this duration.',
    id: 'lockout-duration-minutes',
    key: 'lockout_duration_minutes',
    max: 1440,
    min: 1,
    title: 'Lockout Duration (minutes)',
  },
];

function pickAuthSecuritySettings(settings = {}) {
  return authSecurityFields.reduce((collectedSettings, field) => {
    if (settings[field.key] !== undefined) {
      collectedSettings[field.key] = settings[field.key];
    }

    return collectedSettings;
  }, {});
}

function getAuthSecurityFieldConfig(fieldName) {
  return authSecurityFields.find((field) => field.key === fieldName) ?? null;
}

function normalizeAuthSecurityFieldInput(fieldName, rawValue, fallbackValue) {
  const field = getAuthSecurityFieldConfig(fieldName);

  if (!field) {
    return rawValue;
  }

  const parsedValue = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(parsedValue)) {
    return fallbackValue ?? field.min;
  }

  return Math.max(field.min, Math.min(field.max, parsedValue));
}

function getActiveSettingsPath(pathname) {
  return settingsCards.find((card) => pathname === card.path || pathname.startsWith(`${card.path}/`))
    ?.path;
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

async function showSuccessToast(title) {
  await Swal.fire({
    icon: 'success',
    padding: '0.75rem 1rem',
    position: 'top-end',
    showConfirmButton: false,
    timer: 1800,
    timerProgressBar: true,
    toast: true,
    title,
    width: '19rem',
  });
}

function formatSecurityTimestamp(value) {
  if (!value) {
    return 'Not available';
  }

  const timestamp = new Date(value);

  if (Number.isNaN(timestamp.getTime())) {
    return 'Not available';
  }

  return timestamp.toLocaleString('en-PH');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function fetchDivisionsFromApi() {
  const response = await api.get('/divisions.php');
  return Array.isArray(response.data?.divisions)
    ? response.data.divisions.map((division) => ({
        ...division,
        is_archived: Number(division.is_archived) === 1,
      }))
    : [];
}

async function fetchDesignationsFromApi() {
  const response = await api.get('/designations.php');
  return Array.isArray(response.data?.designations)
    ? response.data.designations.map((designation) => ({
        ...designation,
        is_archived: Number(designation.is_archived) === 1,
      }))
    : [];
}

async function fetchRolesFromApi() {
  const response = await api.get('/roles.php');
  return Array.isArray(response.data?.roles) ? response.data.roles : [];
}

const ROLE_PERMISSION_ACTIONS = ['view', 'create', 'edit', 'delete'];
const MODULE_ACTIONS_BY_KEY = MODULES_BY_CATEGORY.flatMap(({ modules }) => modules).reduce(
  (actionMap, module) => ({
    ...actionMap,
    [module.key]: Array.isArray(module.actions) && module.actions.length > 0
      ? module.actions
      : ROLE_PERMISSION_ACTIONS,
  }),
  {},
);

function createEmptyRolePermissionEntries() {
  return MODULES_BY_CATEGORY.flatMap(({ category, modules }) =>
    modules.map((module) => ({
      actions: [],
      category,
      description: module.description,
      is_enabled: false,
      module_key: module.key,
      module_name: module.name,
    })),
  );
}

function findRolePermissionEntry(permissions, moduleKey) {
  return permissions.find((permission) => permission.module_key === moduleKey) ?? null;
}

function getRolePermissionActions(moduleKey) {
  return MODULE_ACTIONS_BY_KEY[moduleKey] ?? ROLE_PERMISSION_ACTIONS;
}

function normalizeRolePermissionActions(actions = [], moduleKey = '') {
  const selectedActions = new Set(Array.isArray(actions) ? actions : []);
  return getRolePermissionActions(moduleKey).filter((actionKey) => selectedActions.has(actionKey));
}

function getRolePermissionSummary(permissions = []) {
  return permissions.reduce(
    (summary, permission) => ({
      actionCount:
        summary.actionCount +
        normalizeRolePermissionActions(permission.actions, permission.module_key).length,
      moduleCount: summary.moduleCount + (permission.is_enabled ? 1 : 0),
    }),
    {
      actionCount: 0,
      moduleCount: 0,
    },
  );
}

function toRolePermissionPayload(permission) {
  const actions = normalizeRolePermissionActions(permission.actions, permission.module_key);

  return {
    actions,
    category: permission.category,
    is_enabled: actions.length > 0,
    module_key: permission.module_key,
    module_name: permission.module_name,
  };
}

async function fetchLeaveTypesFromApi() {
  const response = await api.get('/leave-types.php');
  return Array.isArray(response.data?.leaveTypes)
    ? response.data.leaveTypes.map((leaveType) => ({
        ...leaveType,
        is_archived: Number(leaveType.is_archived) === 1,
        with_pay:
          leaveType.with_pay === null || leaveType.with_pay === undefined
            ? null
            : Number(leaveType.with_pay) === 1,
      }))
    : [];
}

const emptyLeaveTypeFormState = {
  applicableTo: '',
  daysPerYear: '',
  description: '',
  entitlementRules: '',
  name: '',
  withPay: '',
};

const leaveTypePolicyTemplates = [
  {
    aliases: ['Vacation Leave', 'Vacation'],
    audience: 'All',
    badgeLabel: 'VL',
    badgeTone: 'blue',
    daysLabel: '15/yr',
    entitlement:
      '1.25 days/month earned. Must file in advance. Can be monetized (max 10 days/yr). Unused balance accumulates.',
    label: 'Vacation Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Sick Leave', 'Sick'],
    audience: 'All',
    badgeLabel: 'SL',
    badgeTone: 'mint',
    daysLabel: '15/yr',
    entitlement:
      '1.25 days/month earned. Requires medical certificate for 5+ consecutive days. 50% of SL balance monetized upon retirement.',
    label: 'Sick Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Forced Leave', 'Mandatory/Forced Leave', 'Mandatory/Forced'],
    audience: 'All',
    badgeLabel: 'FL',
    badgeTone: 'sand',
    daysLabel: '5/yr',
    entitlement:
      '5 mandatory days from VL balance annually. Agency-scheduled. Must be availed or it is forfeited.',
    label: 'Forced Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Special Privilege Leave', 'Special Privilege', 'Special Leave'],
    audience: 'All',
    badgeLabel: 'SPL',
    badgeTone: 'lavender',
    daysLabel: '3/yr',
    entitlement:
      '3 days for personal milestones (birthday, wedding anniversary, graduation). Non-cumulative, non-commutative.',
    label: 'Special Privilege',
    payLabel: 'Yes',
  },
  {
    aliases: ['Maternity Leave', 'Maternity'],
    audience: 'Female',
    badgeLabel: 'ML',
    badgeTone: 'rose',
    daysLabel: '105',
    entitlement:
      '105 days for normal delivery; +15 days for solo parents. 60 days for miscarriage/EUP. RA 11210.',
    label: 'Maternity Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Paternity Leave', 'Paternity'],
    audience: 'Male',
    badgeLabel: 'PL',
    badgeTone: 'sky',
    daysLabel: '7',
    entitlement:
      '7 days for the first 4 deliveries of legitimate spouse. RA 8187.',
    label: 'Paternity Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Solo Parent Leave', 'Solo Parent'],
    audience: 'Solo parent',
    badgeLabel: 'Solo',
    badgeTone: 'amber',
    daysLabel: '7/yr',
    entitlement:
      '7 days per year. Must present Solo Parent ID. RA 8972.',
    label: 'Solo Parent Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Study Leave', 'Study'],
    audience: 'All',
    badgeLabel: 'Study',
    badgeTone: 'stone',
    daysLabel: 'Up to 6mo',
    entitlement:
      'Max 6 months with pay for bar/board exam review. Must have 2-yr service. Requires agency approval and return-of-service.',
    label: 'Study Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['VAWC Leave', '10-Day VAWC Leave', '10-Day VAWC'],
    audience: 'Female',
    badgeLabel: 'VAWC',
    badgeTone: 'blush',
    daysLabel: '10/yr',
    entitlement:
      '10 days for victims of violence against women and children. RA 9262. Requires Barangay Protection Order or police report.',
    label: 'VAWC Leave',
    payLabel: 'Yes',
  },
  {
    aliases: [
      'Special Emergency (Calamity) Leave',
      'Special Emergency(Calamity)',
      'Special Emergency Calamity',
      'Calamity Leave',
      'Calamity',
    ],
    audience: 'All',
    badgeLabel: 'Calamity',
    badgeTone: 'coral',
    daysLabel: '5 max',
    entitlement:
      'Up to 5 days for natural/man-made calamities affecting employee or immediate family. Charged against VL. CSC MC No. 2, s. 2012.',
    label: 'Special Emergency',
    payLabel: 'Yes',
  },
  {
    aliases: [
      'Rehabilitation Leave',
      'Rehabilitation Privilege Leave',
      'Rehabilitation Privilege',
    ],
    audience: 'All',
    badgeLabel: 'Rehab',
    badgeTone: 'teal',
    daysLabel: 'Up to 6mo',
    entitlement:
      '6 months for injuries/illness in line of duty. Requires medical certificate. Charged against SL then VL if insufficient.',
    label: 'Rehabilitation Leave',
    payLabel: 'Yes',
  },
  {
    aliases: ['Adoption Leave', 'Adoption'],
    audience: 'All adopters',
    badgeLabel: 'Adoption',
    badgeTone: 'peach',
    daysLabel: '105/7',
    entitlement:
      'Female: 105 days. Male: 7 days. For adopting a child below 7 years old. RA 8552 - Domestic Adoption Act.',
    label: 'Adoption Leave',
    payLabel: 'Yes',
  },
];

function normalizeLeaveTypeTemplateKey(value = '') {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const leaveTypePolicyTemplateLookup = leaveTypePolicyTemplates.reduce((lookup, template, index) => {
  const normalizedTemplate = {
    ...template,
    sortOrder: index,
  };

  template.aliases.forEach((alias) => {
    lookup[normalizeLeaveTypeTemplateKey(alias)] = normalizedTemplate;
  });

  return lookup;
}, {});

function createLeaveTypeBadgeLabel(name = '') {
  const normalizedName = String(name ?? '').trim();

  if (!normalizedName) {
    return '--';
  }

  const words = normalizedName.split(/[^A-Za-z0-9]+/).filter(Boolean);

  if (words.length === 1) {
    return words[0].slice(0, 4);
  }

  return words
    .slice(0, 4)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function buildLeaveTypeDisplayMeta(leaveType, fallbackIndex) {
  const template = leaveTypePolicyTemplateLookup[
    normalizeLeaveTypeTemplateKey(leaveType.name)
  ];

  const hasExplicitWithPay =
    leaveType.with_pay === true || leaveType.with_pay === false;
  const fallbackPayLabel = template?.payLabel ?? 'Check policy';

  return {
    audience:
      leaveType.applicable_to?.trim() || template?.audience || 'As assigned',
    badgeLabel: template?.badgeLabel || createLeaveTypeBadgeLabel(leaveType.name),
    badgeTone: template?.badgeTone || 'neutral',
    daysLabel: leaveType.days_per_year?.trim() || template?.daysLabel || 'Varies',
    entitlement:
      leaveType.entitlement_rules?.trim() ||
      leaveType.description?.trim() ||
      template?.entitlement ||
      'Custom leave type. Update the leave rules to document entitlement and filing requirements.',
    label: leaveType.name?.trim() || template?.label || 'Unnamed leave type',
    payLabel: hasExplicitWithPay ? (leaveType.with_pay ? 'Yes' : 'No') : fallbackPayLabel,
    sortOrder: Number(leaveType.sort_order) || template?.sortOrder || leaveTypePolicyTemplates.length + fallbackIndex,
  };
}

export default function AdminSettingsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const activeSettingsPath = getActiveSettingsPath(location.pathname);

  if (location.pathname.startsWith('/dashboard/settings/division')) {
    return <DivisionSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/designation')) {
    return <DesignationSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/roles')) {
    return <RoleSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/leave-types')) {
    return <LeaveTypeSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/deductions')) {
    return <DeductionSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/security')) {
    return <SecuritySettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/two-factor')) {
    return <TwoFactorSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/math-captcha')) {
    return <MathCaptchaSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/request-limits')) {
    return <RequestLimitsSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/backup-data')) {
    return <BackupDataSettingsSection />;
  }

  if (location.pathname.startsWith('/dashboard/settings/audit-logs')) {
    return <AuditLogsSettingsSection />;
  }

  return (
    <>
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>System settings</h2>
        </div>
        <p className="dashboard-section-copy">
          Manage security, audit tools, backups, and shared admin configuration from
          one workspace.
        </p>
      </div>

      <div className="dashboard-grid settings-grid">
        {settingsOverviewCards.map((card, index) => {
          const isActive = activeSettingsPath === card.path;

          return (
            <article
              className={`dashboard-card settings-card${index === 0 ? ' dashboard-card-primary' : ''}${isActive ? ' settings-card-active' : ''}`}
              key={card.path}
            >
              <h3 className="settings-card-title">{card.title}</h3>
              <div className="settings-card-copy">
                <p className="settings-card-description">{card.description}</p>
              </div>
              <button
                className="settings-card-action"
                disabled={isActive}
                onClick={() => navigate(card.path)}
                type="button"
              >
                {isActive ? 'Opened' : 'Open'}
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}

function DeductionSettingsSection() {
  const navigate = useNavigate();

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Deductions</h2>
        </div>
        <p className="dashboard-section-copy">
          Review the deduction labels currently recognized across attendance and payroll
          workflows.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>
      </div>

      <section className="settings-data-card settings-security-page-card">
        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-deduction settings-data-row-head">
            <span>No.</span>
            <span>Deduction</span>
            <span>Group</span>
            <span>Category</span>
          </div>

          {deductionReferenceRows.map((item, index) => (
            <div className="settings-data-row settings-data-row-deduction" key={item.name}>
              <span>{index + 1}</span>
              <span>{item.name}</span>
              <span>{item.group}</span>
              <span>{item.category}</span>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}

function DivisionSettingsSection() {
  const navigate = useNavigate();
  const [divisions, setDivisions] = useState([]);
  const [divisionName, setDivisionName] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [processingDivisionId, setProcessingDivisionId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadDivisions = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextDivisions = await fetchDivisionsFromApi();

        if (isMounted) {
          setDivisions(nextDivisions);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load divisions right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDivisions();

    return () => {
      isMounted = false;
    };
  }, []);

  const reloadDivisions = async () => {
    const nextDivisions = await fetchDivisionsFromApi();
    setDivisions(nextDivisions);
  };

  const closeModal = () => {
    setDivisionName('');
    setFormError('');
    setIsModalOpen(false);
  };

  const openAddModal = () => {
    setDivisionName('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = divisionName.trim();

    if (!trimmedName) {
      setFormError('Please enter a division name.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      await api.post('/divisions.php', {
        name: trimmedName,
      });
      await reloadDivisions();
      closeModal();
      await showSuccessToast('Division added');
    } catch (error) {
      setFormError(getRequestErrorMessage(error, 'Unable to save the division right now.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditDivision = async (division) => {
    const result = await Swal.fire({
      confirmButtonText: 'Save changes',
      confirmButtonColor: '#cb1747',
      focusConfirm: false,
      input: 'text',
      inputLabel: 'Division name',
      inputValue: division.name,
      inputValidator: (value) => {
        if (!value.trim()) {
          return 'Division name is required.';
        }

        return undefined;
      },
      showCancelButton: true,
      title: 'Edit division',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingDivisionId(division.id);
    setPageError('');

    try {
      await api.put(`/divisions.php?id=${division.id}`, {
        name: result.value.trim(),
      });
      await reloadDivisions();
      await showSuccessToast('Division updated');
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to update the division right now.'));
    } finally {
      setProcessingDivisionId(null);
    }
  };

  const handleArchiveDivision = async (division) => {
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Archive',
      icon: 'warning',
      showCancelButton: true,
      text: `Archive "${division.name}"?`,
      title: 'Archive division',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingDivisionId(division.id);
    setPageError('');

    try {
      await api.put(`/divisions.php?id=${division.id}`, {
        isArchived: true,
      });
      await reloadDivisions();
      await showSuccessToast('Division archived');
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to archive the division right now.'));
    } finally {
      setProcessingDivisionId(null);
    }
  };

  const handleDeleteDivision = async (division) => {
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#c73756',
      confirmButtonText: 'Delete',
      icon: 'warning',
      showCancelButton: true,
      text: `Delete "${division.name}" permanently?`,
      title: 'Delete division',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingDivisionId(division.id);
    setPageError('');

    try {
      await api.delete(`/divisions.php?id=${division.id}`);
      await reloadDivisions();
      await showSuccessToast('Division deleted');
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to delete the division right now.'));
    } finally {
      setProcessingDivisionId(null);
    }
  };

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Division</h2>
        </div>
        <p className="dashboard-section-copy">
          Review all saved office divisions used across employee records and
          workflow assignments.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <button className="user-management-add" onClick={openAddModal} type="button">
            <Plus size={16} strokeWidth={2.2} />
            <span>Add division</span>
          </button>

          <div className="settings-detail-pill">
            <Building2 size={16} strokeWidth={2.2} />
            <span>{`${divisions.length} division${divisions.length === 1 ? '' : 's'}`}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card">
        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-division">
            <span>#</span>
            <span>Division</span>
            <span>Actions</span>
          </div>

          {isLoading ? (
            <div className="settings-data-empty">Loading divisions...</div>
          ) : divisions.length === 0 ? (
            <div className="settings-data-empty">No divisions found.</div>
          ) : (
            divisions.map((division, index) => (
              <div
                className="settings-data-row settings-data-row-division"
                key={division.id}
              >
                <span>{index + 1}</span>
                <span>{division.name}</span>
                <div className="settings-action-group">
                  <button
                    className="user-action-button"
                    disabled={isSaving || processingDivisionId === division.id}
                    onClick={() => handleEditDivision(division)}
                    type="button"
                  >
                    <Pencil size={14} strokeWidth={2.2} />
                    <span>Edit</span>
                  </button>

                  <button
                    className="user-action-button settings-action-archive"
                    disabled={
                      isSaving || processingDivisionId === division.id || division.is_archived
                    }
                    onClick={() => handleArchiveDivision(division)}
                    type="button"
                  >
                    <Archive size={14} strokeWidth={2.2} />
                    <span>{division.is_archived ? 'Archived' : 'Archive'}</span>
                  </button>

                  <button
                    className="user-action-button user-action-delete"
                    disabled={isSaving || processingDivisionId === division.id}
                    onClick={() => handleDeleteDivision(division)}
                    type="button"
                  >
                    <Trash2 size={14} strokeWidth={2.2} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal settings-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Division Form</p>
                <h3>Add division</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form" onSubmit={handleSubmit}>
              <label className="user-modal-field" htmlFor="division-name">
                <span>Division Name</span>
                <input
                  id="division-name"
                  onChange={(event) => {
                    setDivisionName(event.target.value);
                    setFormError('');
                  }}
                  placeholder="Enter division name"
                  type="text"
                  value={divisionName}
                />
              </label>

              {formError ? <p className="auth-error">{formError}</p> : null}

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>
                <button className="user-management-add" disabled={isSaving} type="submit">
                  {isSaving ? 'Adding...' : 'Add division'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function DesignationSettingsSection() {
  const location = useLocation();
  const settingsContext = getSettingsSectionContext(location.pathname);
  const [designations, setDesignations] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [designationName, setDesignationName] = useState('');
  const [divisionId, setDivisionId] = useState('');
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [processingDesignationId, setProcessingDesignationId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const activeDivisions = divisions.filter((division) => !division.is_archived);

  useEffect(() => {
    let isMounted = true;

    const loadDesignationData = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const [nextDesignations, nextDivisions] = await Promise.all([
          fetchDesignationsFromApi(),
          fetchDivisionsFromApi(),
        ]);

        if (isMounted) {
          setDesignations(nextDesignations);
          setDivisions(nextDivisions);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load designations right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadDesignationData();

    return () => {
      isMounted = false;
    };
  }, []);

  const reloadDesignations = async () => {
    const nextDesignations = await fetchDesignationsFromApi();
    setDesignations(nextDesignations);
  };

  const closeModal = () => {
    setDesignationName('');
    setDivisionId('');
    setFormError('');
    setIsModalOpen(false);
  };

  const openAddModal = () => {
    setDesignationName('');
    setDivisionId(activeDivisions[0]?.id ? String(activeDivisions[0].id) : '');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = designationName.trim();

    if (!trimmedName) {
      setFormError('Please enter a designation name.');
      return;
    }

    if (!divisionId) {
      setFormError('Please select a division.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      await api.post('/designations.php', {
        divisionId,
        name: trimmedName,
      });
      await reloadDesignations();
      closeModal();
      await showSuccessToast('Designation added');
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, 'Unable to save the designation right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditDesignation = async (designation) => {
    const divisionOptions = activeDivisions
      .map(
        (division) =>
          `<option value="${division.id}"${
            Number(division.id) === Number(designation.division_id) ? ' selected' : ''
          }>${escapeHtml(division.name)}</option>`,
      )
      .join('');

    const result = await Swal.fire({
      confirmButtonColor: '#cb1747',
      confirmButtonText: 'Save changes',
      focusConfirm: false,
      html: `
        <label class="swal2-field-label" for="swal-designation-name">Designation / Position</label>
        <input id="swal-designation-name" class="swal2-input" value="${escapeHtml(designation.name)}" />
        <label class="swal2-field-label" for="swal-designation-division">Division</label>
        <select id="swal-designation-division" class="swal2-select">
          <option value="">Select a division</option>
          ${divisionOptions}
        </select>
      `,
      preConfirm: () => {
        const nameInput = document.getElementById('swal-designation-name');
        const divisionInput = document.getElementById('swal-designation-division');
        const nextName = nameInput?.value.trim() ?? '';
        const nextDivisionId = divisionInput?.value ?? '';

        if (!nextName) {
          Swal.showValidationMessage('Designation name is required.');
          return false;
        }

        if (!nextDivisionId) {
          Swal.showValidationMessage('Please select a division.');
          return false;
        }

        return {
          divisionId: nextDivisionId,
          name: nextName,
        };
      },
      showCancelButton: true,
      title: 'Edit designation',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingDesignationId(designation.id);
    setPageError('');

    try {
      await api.put(`/designations.php?id=${designation.id}`, result.value);
      await reloadDesignations();
      await showSuccessToast('Designation updated');
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to update the designation right now.'),
      );
    } finally {
      setProcessingDesignationId(null);
    }
  };

  const handleArchiveDesignation = async (designation) => {
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Archive',
      icon: 'warning',
      showCancelButton: true,
      text: `Archive "${designation.name}"?`,
      title: 'Archive designation',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingDesignationId(designation.id);
    setPageError('');

    try {
      await api.put(`/designations.php?id=${designation.id}`, {
        isArchived: true,
      });
      await reloadDesignations();
      await showSuccessToast('Designation archived');
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to archive the designation right now.'),
      );
    } finally {
      setProcessingDesignationId(null);
    }
  };

  const handleDeleteDesignation = async (designation) => {
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#c73756',
      confirmButtonText: 'Delete',
      icon: 'warning',
      showCancelButton: true,
      text: `Delete "${designation.name}" permanently?`,
      title: 'Delete designation',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingDesignationId(designation.id);
    setPageError('');

    try {
      await api.delete(`/designations.php?id=${designation.id}`);
      await reloadDesignations();
      await showSuccessToast('Designation deleted');
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to delete the designation right now.'),
      );
    } finally {
      setProcessingDesignationId(null);
    }
  };

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">{settingsContext.kicker}</p>
          <h2>Designation</h2>
        </div>
        <p className="dashboard-section-copy">
          Review all designation and position records together with the division
          they belong to.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <SettingsBackButton />

        <div className="settings-detail-actions">
          <button
            className="user-management-add"
            disabled={!isLoading && activeDivisions.length === 0}
            onClick={openAddModal}
            type="button"
          >
            <Plus size={16} strokeWidth={2.2} />
            <span>Add designation</span>
          </button>

          <div className="settings-detail-pill">
            <BriefcaseBusiness size={16} strokeWidth={2.2} />
            <span>
              {`${designations.length} designation${designations.length === 1 ? '' : 's'}`}
            </span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card">
        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-designation">
            <span>#</span>
            <span>Designation / Position</span>
            <span>Division</span>
            <span>Actions</span>
          </div>

          {isLoading ? (
            <div className="settings-data-empty">Loading designations...</div>
          ) : designations.length === 0 ? (
            <div className="settings-data-empty">No designations found.</div>
          ) : (
            designations.map((designation, index) => (
              <div
                className="settings-data-row settings-data-row-designation"
                key={designation.id}
              >
                <span>{index + 1}</span>
                <span>{designation.name}</span>
                <span>{designation.division}</span>
                <div className="settings-action-group">
                  <button
                    className="user-action-button"
                    disabled={isSaving || processingDesignationId === designation.id}
                    onClick={() => handleEditDesignation(designation)}
                    type="button"
                  >
                    <Pencil size={14} strokeWidth={2.2} />
                    <span>Edit</span>
                  </button>

                  <button
                    className="user-action-button settings-action-archive"
                    disabled={
                      isSaving ||
                      processingDesignationId === designation.id ||
                      designation.is_archived
                    }
                    onClick={() => handleArchiveDesignation(designation)}
                    type="button"
                  >
                    <Archive size={14} strokeWidth={2.2} />
                    <span>{designation.is_archived ? 'Archived' : 'Archive'}</span>
                  </button>

                  <button
                    className="user-action-button user-action-delete"
                    disabled={isSaving || processingDesignationId === designation.id}
                    onClick={() => handleDeleteDesignation(designation)}
                    type="button"
                  >
                    <Trash2 size={14} strokeWidth={2.2} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal settings-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Designation Form</p>
                <h3>Add designation</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form" onSubmit={handleSubmit}>
              <label className="user-modal-field" htmlFor="designation-name">
                <span>Designation / Position</span>
                <input
                  id="designation-name"
                  onChange={(event) => {
                    setDesignationName(event.target.value);
                    setFormError('');
                  }}
                  placeholder="Enter designation or position"
                  type="text"
                  value={designationName}
                />
              </label>

              <label className="user-modal-field" htmlFor="designation-division">
                <span>Division</span>
                <select
                  id="designation-division"
                  onChange={(event) => {
                    setDivisionId(event.target.value);
                    setFormError('');
                  }}
                  value={divisionId}
                >
                  <option value="">Select a division</option>
                  {activeDivisions.map((division) => (
                    <option key={division.id} value={division.id}>
                      {division.name}
                    </option>
                  ))}
                </select>
              </label>

              {formError ? <p className="auth-error">{formError}</p> : null}

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>
                <button className="user-management-add" disabled={isSaving} type="submit">
                  {isSaving ? 'Adding...' : 'Add designation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function RoleSettingsSection() {
  const location = useLocation();
  const settingsContext = getSettingsSectionContext(location.pathname);
  const [roles, setRoles] = useState([]);
  const [roleName, setRoleName] = useState('');
  const [rolePermissions, setRolePermissions] = useState(() => createEmptyRolePermissionEntries());
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadRoles = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextRoles = await fetchRolesFromApi();

        if (isMounted) {
          setRoles(nextRoles);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(getRequestErrorMessage(error, 'Unable to load roles right now.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadRoles();

    return () => {
      isMounted = false;
    };
  }, []);

  const reloadRoles = async () => {
    const nextRoles = await fetchRolesFromApi();
    setRoles(nextRoles);
  };

  const closeModal = () => {
    setRoleName('');
    setRolePermissions(createEmptyRolePermissionEntries());
    setFormError('');
    setIsModalOpen(false);
  };

  const openAddModal = () => {
    setRoleName('');
    setRolePermissions(createEmptyRolePermissionEntries());
    setFormError('');
    setIsModalOpen(true);
  };

  const togglePermissionAction = (moduleKey, actionKey, isChecked) => {
    setRolePermissions((currentPermissions) =>
      currentPermissions.map((permission) => {
        if (permission.module_key !== moduleKey) {
          return permission;
        }

        const nextActionSet = new Set(permission.actions);

        if (isChecked) {
          nextActionSet.add(actionKey);
        } else {
          nextActionSet.delete(actionKey);
        }

        const actions = normalizeRolePermissionActions(Array.from(nextActionSet), moduleKey);

        return {
          ...permission,
          actions,
          is_enabled: actions.length > 0,
        };
      }),
    );
    setFormError('');
  };

  const toggleModuleActions = (moduleKey) => {
    setRolePermissions((currentPermissions) =>
      currentPermissions.map((permission) => {
        if (permission.module_key !== moduleKey) {
          return permission;
        }

        const availableActions = getRolePermissionActions(moduleKey);
        const hasEveryAction = availableActions.every((actionKey) =>
          permission.actions.includes(actionKey),
        );
        const actions = hasEveryAction ? [] : availableActions;

        return {
          ...permission,
          actions,
          is_enabled: actions.length > 0,
        };
      }),
    );
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = roleName.trim();

    if (!trimmedName) {
      setFormError('Please enter a role name.');
      return;
    }

    const roleAlreadyExists = roles.some(
      (role) => String(role.name ?? '').trim().toLowerCase() === trimmedName.toLowerCase(),
    );

    if (roleAlreadyExists) {
      setFormError('A role with this name already exists.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      await api.post('/roles.php', {
        name: trimmedName,
        permissions: rolePermissions.map(toRolePermissionPayload),
      });
      await reloadRoles();
      closeModal();
      window.dispatchEvent(new Event(PERMISSIONS_UPDATED_EVENT));
      await showSuccessToast('Role added with permissions');
    } catch (error) {
      setFormError(getRequestErrorMessage(error, 'Unable to save the role right now.'));
    } finally {
      setIsSaving(false);
    }
  };

  const permissionSummary = getRolePermissionSummary(rolePermissions);

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">{settingsContext.kicker}</p>
          <h2>Roles</h2>
        </div>
        <p className="dashboard-section-copy">
          Review existing role records and add new role entries for permissions
          setup and future access structures.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <SettingsBackButton />

        <div className="settings-detail-actions">
          <button className="user-management-add" onClick={openAddModal} type="button">
            <Plus size={16} strokeWidth={2.2} />
            <span>Add Role</span>
          </button>

          <div className="settings-detail-pill">
            <BriefcaseBusiness size={16} strokeWidth={2.2} />
            <span>{`${roles.length} role${roles.length === 1 ? '' : 's'}`}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error settings-security-page-message">{pageError}</p> : null}

      <section className="settings-data-card">
        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-role">
            <span>#</span>
            <span>Role</span>
            <span>Created</span>
          </div>

          {isLoading ? (
            <div className="settings-data-empty">Loading roles...</div>
          ) : roles.length === 0 ? (
            <div className="settings-data-empty">No roles found.</div>
          ) : (
            roles.map((role, index) => (
              <div className="settings-data-row settings-data-row-role" key={role.id}>
                <span>{index + 1}</span>
                <span>{role.name}</span>
                <span>{formatSecurityTimestamp(role.created_at)}</span>
              </div>
            ))
          )}
        </div>
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal settings-modal settings-role-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Role Form</p>
                <h3>Add Role</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form role-permission-form" onSubmit={handleSubmit}>
              <label className="user-modal-field" htmlFor="role-name">
                <span>Role Name</span>
                <input
                  id="role-name"
                  onChange={(event) => {
                    setRoleName(event.target.value);
                    setFormError('');
                  }}
                  placeholder="Editor, Viewer, Manager"
                  type="text"
                  value={roleName}
                />
              </label>

              <div className="role-permission-summary">
                <span>{`${permissionSummary.moduleCount} modules selected`}</span>
                <span>{`${permissionSummary.actionCount} access levels selected`}</span>
              </div>

              <div className="role-permission-catalog">
                {MODULES_BY_CATEGORY.map((categoryGroup) => {
                  const categorySelectedCount = categoryGroup.modules.filter((module) => {
                    const permission = findRolePermissionEntry(rolePermissions, module.key);
                    return permission?.is_enabled;
                  }).length;

                  return (
                    <section className="role-permission-category" key={categoryGroup.category}>
                      <div className="role-permission-category-head">
                        <p>{categoryGroup.category}</p>
                        <span>{`${categorySelectedCount}/${categoryGroup.modules.length}`}</span>
                      </div>

                      <div className="role-permission-module-list">
                        {categoryGroup.modules.map((module) => {
                          const permission = findRolePermissionEntry(rolePermissions, module.key);
                          const selectedActions = permission?.actions ?? [];
                          const availableActions = getRolePermissionActions(module.key);
                          const hasEveryAction = availableActions.every((actionKey) =>
                            selectedActions.includes(actionKey),
                          );

                          return (
                            <article
                              className={`role-permission-module${
                                permission?.is_enabled ? ' is-enabled' : ''
                              }`}
                              key={module.key}
                            >
                              <div className="role-permission-module-head">
                                <div className="role-permission-module-copy">
                                  <strong>{module.name}</strong>
                                  <span>{module.key}</span>
                                </div>

                                <button
                                  className="role-permission-select-toggle"
                                  onClick={() => toggleModuleActions(module.key)}
                                  type="button"
                                >
                                  {hasEveryAction ? 'Deselect all' : 'Select all'}
                                </button>
                              </div>

                              <div className="role-permission-action-grid">
                                {availableActions.map((actionKey) => {
                                  const actionId = `role-${module.key}-${actionKey}`
                                    .toLowerCase()
                                    .replace(/[^a-z0-9]+/g, '-');

                                  return (
                                    <label
                                      className="role-permission-action-checkbox"
                                      htmlFor={actionId}
                                      key={actionKey}
                                    >
                                      <input
                                        checked={selectedActions.includes(actionKey)}
                                        id={actionId}
                                        onChange={(event) =>
                                          togglePermissionAction(
                                            module.key,
                                            actionKey,
                                            event.target.checked,
                                          )
                                        }
                                        type="checkbox"
                                      />
                                      <span>{ACTION_LABELS[actionKey] ?? actionKey}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>

              {formError ? <p className="auth-error">{formError}</p> : null}

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>

                <button className="user-management-add" disabled={isSaving} type="submit">
                  <Plus size={16} strokeWidth={2.2} />
                  <span>{isSaving ? 'Saving...' : 'Save Role'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function LeaveTypeSettingsSection() {
  const location = useLocation();
  const settingsContext = getSettingsSectionContext(location.pathname);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaveTypeForm, setLeaveTypeForm] = useState(emptyLeaveTypeFormState);
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [processingLeaveTypeId, setProcessingLeaveTypeId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadLeaveTypes = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextLeaveTypes = await fetchLeaveTypesFromApi();

        if (isMounted) {
          setLeaveTypes(nextLeaveTypes);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load leave types right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadLeaveTypes();

    return () => {
      isMounted = false;
    };
  }, []);

  const reloadLeaveTypes = async () => {
    const nextLeaveTypes = await fetchLeaveTypesFromApi();
    setLeaveTypes(nextLeaveTypes);
  };

  const updateLeaveTypeFormField = (fieldName, value) => {
    setLeaveTypeForm((currentForm) => ({
      ...currentForm,
      [fieldName]: value,
    }));
    setFormError('');
  };

  const closeModal = () => {
    setLeaveTypeForm(emptyLeaveTypeFormState);
    setFormError('');
    setIsModalOpen(false);
  };

  const openAddModal = () => {
    setLeaveTypeForm(emptyLeaveTypeFormState);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedName = leaveTypeForm.name.trim();
    const trimmedDescription = leaveTypeForm.description.trim();
    const trimmedEntitlementRules = leaveTypeForm.entitlementRules.trim();
    const trimmedDaysPerYear = leaveTypeForm.daysPerYear.trim();
    const trimmedApplicableTo = leaveTypeForm.applicableTo.trim();

    if (!trimmedName) {
      setFormError('Please enter a leave type name.');
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      await api.post('/leave-types.php', {
        applicable_to: trimmedApplicableTo,
        days_per_year: trimmedDaysPerYear,
        description: trimmedDescription,
        entitlement_rules: trimmedEntitlementRules,
        name: trimmedName,
        with_pay:
          leaveTypeForm.withPay === '' ? null : leaveTypeForm.withPay === '1',
      });
      await reloadLeaveTypes();
      closeModal();
      await showSuccessToast('Leave type added');
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, 'Unable to save the leave type right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditLeaveType = async (leaveType) => {
    const withPayValue =
      leaveType.with_pay === true ? '1' : leaveType.with_pay === false ? '0' : '';
    const result = await Swal.fire({
      confirmButtonColor: '#cb1747',
      confirmButtonText: 'Save changes',
      focusConfirm: false,
      html: `
        <label class="swal2-field-label" for="swal-leave-type-name">Leave type</label>
        <input id="swal-leave-type-name" class="swal2-input" value="${escapeHtml(leaveType.name)}" />
        <label class="swal2-field-label" for="swal-leave-type-description">Short description</label>
        <textarea id="swal-leave-type-description" class="swal2-textarea" placeholder="Enter short description">${escapeHtml(
          leaveType.description ?? '',
        )}</textarea>
        <label class="swal2-field-label" for="swal-leave-type-entitlement-rules">Entitlement / Rules</label>
        <textarea id="swal-leave-type-entitlement-rules" class="swal2-textarea" placeholder="Enter entitlement or rules">${escapeHtml(
          leaveType.entitlement_rules ?? '',
        )}</textarea>
        <label class="swal2-field-label" for="swal-leave-type-days-per-year">Days/Yr</label>
        <input id="swal-leave-type-days-per-year" class="swal2-input" placeholder="e.g. 15/yr or Up to 6mo" value="${escapeHtml(
          leaveType.days_per_year ?? '',
        )}" />
        <label class="swal2-field-label" for="swal-leave-type-with-pay">With pay?</label>
        <select id="swal-leave-type-with-pay" class="swal2-select">
          <option value="" ${withPayValue === '' ? 'selected' : ''}>Not set</option>
          <option value="1" ${withPayValue === '1' ? 'selected' : ''}>Yes</option>
          <option value="0" ${withPayValue === '0' ? 'selected' : ''}>No</option>
        </select>
        <label class="swal2-field-label" for="swal-leave-type-applicable-to">Who</label>
        <input id="swal-leave-type-applicable-to" class="swal2-input" placeholder="e.g. All, Female, Solo parent" value="${escapeHtml(
          leaveType.applicable_to ?? '',
        )}" />
      `,
      preConfirm: () => {
        const nameInput = document.getElementById('swal-leave-type-name');
        const descriptionInput = document.getElementById('swal-leave-type-description');
        const entitlementRulesInput = document.getElementById(
          'swal-leave-type-entitlement-rules',
        );
        const daysPerYearInput = document.getElementById('swal-leave-type-days-per-year');
        const withPayInput = document.getElementById('swal-leave-type-with-pay');
        const applicableToInput = document.getElementById('swal-leave-type-applicable-to');
        const nextName = nameInput?.value.trim() ?? '';
        const nextDescription = descriptionInput?.value.trim() ?? '';
        const nextEntitlementRules = entitlementRulesInput?.value.trim() ?? '';
        const nextDaysPerYear = daysPerYearInput?.value.trim() ?? '';
        const nextWithPay = withPayInput?.value ?? '';
        const nextApplicableTo = applicableToInput?.value.trim() ?? '';

        if (!nextName) {
          Swal.showValidationMessage('Leave type name is required.');
          return false;
        }

        return {
          applicable_to: nextApplicableTo,
          days_per_year: nextDaysPerYear,
          description: nextDescription,
          entitlement_rules: nextEntitlementRules,
          name: nextName,
          with_pay: nextWithPay === '' ? null : nextWithPay === '1',
        };
      },
      showCancelButton: true,
      title: 'Edit leave type',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingLeaveTypeId(leaveType.id);
    setPageError('');

    try {
      await api.put(`/leave-types.php?id=${leaveType.id}`, result.value);
      await reloadLeaveTypes();
      await showSuccessToast('Leave type updated');
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to update the leave type right now.'),
      );
    } finally {
      setProcessingLeaveTypeId(null);
    }
  };

  const handleToggleLeaveTypeStatus = async (leaveType) => {
    const leaveTypeLabel = leaveType.label || leaveType.name;
    const isInactive = Boolean(leaveType.is_archived);
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: isInactive ? '#15803d' : '#d97706',
      confirmButtonText: isInactive ? 'Activate' : 'Inactivate',
      icon: 'warning',
      showCancelButton: true,
      text: isInactive
        ? `Mark "${leaveTypeLabel}" as active again?`
        : `Mark "${leaveTypeLabel}" as inactive?`,
      title: isInactive ? 'Activate leave type' : 'Inactivate leave type',
    });

    if (!result.isConfirmed) {
      return;
    }

    setProcessingLeaveTypeId(leaveType.id);
    setPageError('');

    try {
      await api.put(`/leave-types.php?id=${leaveType.id}`, {
        isArchived: !isInactive,
      });
      await reloadLeaveTypes();
      await showSuccessToast(isInactive ? 'Leave type activated' : 'Leave type inactivated');
    } catch (error) {
      setPageError(
        getRequestErrorMessage(
          error,
          isInactive
            ? 'Unable to activate the leave type right now.'
            : 'Unable to inactivate the leave type right now.',
        ),
      );
    } finally {
      setProcessingLeaveTypeId(null);
    }
  };

  const leaveTypeDisplayRows = useMemo(
    () =>
      leaveTypes
        .map((leaveType, index) => ({
          ...leaveType,
          ...buildLeaveTypeDisplayMeta(leaveType, index),
        }))
        .sort((leftRow, rightRow) => {
          if (leftRow.sortOrder !== rightRow.sortOrder) {
            return leftRow.sortOrder - rightRow.sortOrder;
          }

          if (Number(leftRow.is_archived) !== Number(rightRow.is_archived)) {
            return Number(leftRow.is_archived) - Number(rightRow.is_archived);
          }

          return String(leftRow.label).localeCompare(String(rightRow.label));
        }),
    [leaveTypes],
  );

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">{settingsContext.kicker}</p>
          <h2>Leave Types</h2>
        </div>
        <p className="dashboard-section-copy">
          Manage the leave categories available for filing, approvals, and future
          leave workflow rules.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <SettingsBackButton />

        <div className="settings-detail-actions">
          <button className="user-management-add" onClick={openAddModal} type="button">
            <Plus size={16} strokeWidth={2.2} />
            <span>Add leave type</span>
          </button>

          <div className="settings-detail-pill">
            <ClipboardList size={16} strokeWidth={2.2} />
            <span>{`${leaveTypeDisplayRows.length} leave type${
              leaveTypeDisplayRows.length === 1 ? '' : 's'
            }`}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card">
        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-leave-type">
            <span>Type</span>
            <span>Entitlement / Rules</span>
            <span>Days/Yr</span>
            <span>With Pay?</span>
            <span>Who</span>
            <span>Actions</span>
          </div>

          {isLoading ? (
            <div className="settings-data-empty">Loading leave types...</div>
          ) : leaveTypeDisplayRows.length === 0 ? (
            <div className="settings-data-empty">No leave types found.</div>
          ) : (
            leaveTypeDisplayRows.map((leaveType) => (
              <div
                className="settings-data-row settings-data-row-leave-type"
                key={leaveType.id}
              >
                <div className="settings-leave-type-cell" data-label="Type">
                  <span
                    className={`settings-leave-type-badge is-${leaveType.badgeTone}`}
                  >
                    {leaveType.badgeLabel}
                  </span>

                  <div className="settings-leave-type-copy">
                    <strong>{leaveType.label}</strong>
                    {leaveType.is_archived ? (
                      <span className="settings-leave-type-state is-archived">
                        Inactive
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="settings-leave-type-rules" data-label="Entitlement / Rules">
                  <p>{leaveType.entitlement}</p>
                </div>

                <div className="settings-leave-type-metric" data-label="Days/Yr">
                  {leaveType.daysLabel}
                </div>

                <div className="settings-leave-type-pay" data-label="With Pay?">
                  <span
                    className={`settings-leave-type-pay-pill${
                      leaveType.payLabel === 'Yes' ? ' is-paid' : ''
                    }`}
                  >
                    {leaveType.payLabel}
                  </span>
                </div>

                <div className="settings-leave-type-audience" data-label="Who">
                  {leaveType.audience}
                </div>

                <div
                  className="settings-action-group settings-leave-type-actions"
                  data-label="Actions"
                >
                  <button
                    aria-label={`Edit ${leaveType.label}`}
                    className="user-action-button settings-leave-type-action-button"
                    disabled={isSaving || processingLeaveTypeId === leaveType.id}
                    onClick={() => handleEditLeaveType(leaveType)}
                    title="Edit leave type"
                    type="button"
                  >
                    <Pencil size={14} strokeWidth={2.2} />
                  </button>

                  <button
                    aria-label={
                      leaveType.is_archived
                        ? `Activate ${leaveType.label}`
                        : `Inactivate ${leaveType.label}`
                    }
                    className={`user-action-button settings-leave-type-action-button ${
                      leaveType.is_archived ? 'user-action-restore' : 'settings-action-archive'
                    }`}
                    disabled={isSaving || processingLeaveTypeId === leaveType.id}
                    onClick={() => handleToggleLeaveTypeStatus(leaveType)}
                    title={leaveType.is_archived ? 'Activate leave type' : 'Inactivate leave type'}
                    type="button"
                  >
                    {leaveType.is_archived ? (
                      <RefreshCw size={14} strokeWidth={2.2} />
                    ) : (
                      <Archive size={14} strokeWidth={2.2} />
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal settings-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">Leave Type Form</p>
                <h3>Add leave type</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form" onSubmit={handleSubmit}>
              <label className="user-modal-field" htmlFor="leave-type-name">
                <span>Leave Type</span>
                <input
                  id="leave-type-name"
                  onChange={(event) => updateLeaveTypeFormField('name', event.target.value)}
                  placeholder="Enter leave type name"
                  type="text"
                  value={leaveTypeForm.name}
                />
              </label>

              <label className="user-modal-field" htmlFor="leave-type-description">
                <span>Short Description</span>
                <textarea
                  id="leave-type-description"
                  onChange={(event) =>
                    updateLeaveTypeFormField('description', event.target.value)
                  }
                  placeholder="Enter short description"
                  rows={3}
                  value={leaveTypeForm.description}
                />
              </label>

              <label className="user-modal-field" htmlFor="leave-type-entitlement-rules">
                <span>Entitlement / Rules</span>
                <textarea
                  id="leave-type-entitlement-rules"
                  onChange={(event) =>
                    updateLeaveTypeFormField('entitlementRules', event.target.value)
                  }
                  placeholder="Enter entitlement details or filing rules"
                  rows={4}
                  value={leaveTypeForm.entitlementRules}
                />
              </label>

              <label className="user-modal-field" htmlFor="leave-type-days-per-year">
                <span>Days/Yr</span>
                <input
                  id="leave-type-days-per-year"
                  onChange={(event) =>
                    updateLeaveTypeFormField('daysPerYear', event.target.value)
                  }
                  placeholder="e.g. 15/yr or Up to 6mo"
                  type="text"
                  value={leaveTypeForm.daysPerYear}
                />
              </label>

              <label className="user-modal-field" htmlFor="leave-type-with-pay">
                <span>With Pay?</span>
                <select
                  id="leave-type-with-pay"
                  onChange={(event) =>
                    updateLeaveTypeFormField('withPay', event.target.value)
                  }
                  value={leaveTypeForm.withPay}
                >
                  <option value="">Not set</option>
                  <option value="1">Yes</option>
                  <option value="0">No</option>
                </select>
              </label>

              <label className="user-modal-field" htmlFor="leave-type-applicable-to">
                <span>Who</span>
                <input
                  id="leave-type-applicable-to"
                  onChange={(event) =>
                    updateLeaveTypeFormField('applicableTo', event.target.value)
                  }
                  placeholder="e.g. All, Female, Solo parent"
                  type="text"
                  value={leaveTypeForm.applicableTo}
                />
              </label>

              {formError ? <p className="auth-error">{formError}</p> : null}

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>
                <button className="user-management-add" disabled={isSaving} type="submit">
                  {isSaving ? 'Adding...' : 'Add leave type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function SecuritySettingsSection() {
  const navigate = useNavigate();
  const [blockedAccounts, setBlockedAccounts] = useState([]);
  const [blockedAccountsError, setBlockedAccountsError] = useState('');
  const [formData, setFormData] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUnlockingUserId, setIsUnlockingUserId] = useState(null);
  const [pageError, setPageError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadSettings = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/auth.php');
        const nextSettings = normalizeSystemSettings({
          ...DEFAULT_SYSTEM_SETTINGS,
          ...(response.data?.settings ?? {}),
        });
        const nextBlockedAccounts = Array.isArray(response.data?.blockedAccounts)
          ? response.data.blockedAccounts
          : [];

        if (isMounted) {
          setBlockedAccounts(nextBlockedAccounts);
          setBlockedAccountsError('');
          setFormData(nextSettings);
          storeSystemSettings(nextSettings);
        }
      } catch (error) {
        if (isMounted) {
          setBlockedAccounts([]);
          setPageError(
            getRequestErrorMessage(error, 'Unable to load security settings right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const handleFieldChange = (fieldName) => (event) => {
    setFormData((currentValue) => ({
      ...currentValue,
      [fieldName]: event.target.value,
    }));
    setFormError('');
  };

  const handleFieldBlur = (fieldName) => () => {
    setFormData((currentValue) => ({
      ...currentValue,
      [fieldName]: normalizeAuthSecurityFieldInput(
        fieldName,
        currentValue[fieldName],
        DEFAULT_SYSTEM_SETTINGS[fieldName],
      ),
    }));
    setFormError('');
  };

  const handleUnlockAccount = async (blockedAccount) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#c73756',
      confirmButtonText: 'Unlock account',
      icon: 'warning',
      showCancelButton: true,
      text: `This will clear the lockout for ${blockedAccount.username || blockedAccount.email || 'this user'} and allow them to sign in again immediately.`,
      title: 'Unlock blocked account?',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setBlockedAccountsError('');
    setIsUnlockingUserId(blockedAccount.id);

    try {
      await api.post('/auth.php?action=unlock', {
        userId: blockedAccount.id,
      });
      setBlockedAccounts((currentAccounts) =>
        currentAccounts.filter((account) => account.id !== blockedAccount.id),
      );
      await showSuccessToast('Blocked account unlocked');
    } catch (error) {
      setBlockedAccountsError(
        getRequestErrorMessage(error, 'Unable to unlock the blocked account right now.'),
      );
    } finally {
      setIsUnlockingUserId(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextSettings = normalizeSystemSettings(formData);

    if (nextSettings.password_max_length < nextSettings.password_min_length) {
      setFormError(
        `Maximum password length cannot be lower than the current minimum password length of ${nextSettings.password_min_length} characters.`,
      );
      return;
    }

    setIsSaving(true);
    setFormError('');
    setPageError('');

    try {
      const response = await api.put('/auth.php', {
        settings: pickAuthSecuritySettings(nextSettings),
      });
      const savedSettings = normalizeSystemSettings({
        ...nextSettings,
        ...(response.data?.settings ?? {}),
      });
      setFormData(savedSettings);
      storeSystemSettings(savedSettings);
      await showSuccessToast('Security settings updated');
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, 'Unable to save the security settings right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Security Settings</h2>
        </div>
        <p className="dashboard-section-copy">
          Save the password, expiry, timeout, and lockout rules used by the system.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <button
            className="settings-card-action"
            disabled={isLoading || isSaving || isUnlockingUserId !== null}
            onClick={() => setRefreshKey((currentValue) => currentValue + 1)}
            type="button"
          >
            <RefreshCw size={16} strokeWidth={2.2} />
            <span>Refresh</span>
          </button>

          <div className="settings-detail-pill">
            <span>{`${blockedAccounts.length} blocked account${blockedAccounts.length === 1 ? '' : 's'}`}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card settings-security-page-card">
        <form className="settings-security-page-form" onSubmit={handleSubmit}>
          <div className="settings-security-page-fields">
            {authSecurityFields.map((field) => (
              <label className="settings-security-page-row" htmlFor={field.id} key={field.key}>
                <div className="settings-security-page-row-copy">
                  <span className="settings-security-page-row-title">{field.title}</span>
                  <span className="settings-security-page-row-description">
                    {field.description}
                  </span>
                </div>

                <input
                  disabled={isLoading || isSaving}
                  id={field.id}
                  inputMode="numeric"
                  max={field.max}
                  min={field.min}
                  onBlur={handleFieldBlur(field.key)}
                  onChange={handleFieldChange(field.key)}
                  step="1"
                  type="number"
                  value={formData[field.key]}
                />
              </label>
            ))}
          </div>

          {formError ? <p className="auth-error settings-security-page-message">{formError}</p> : null}

          <div className="settings-security-page-footer">
            <button
              className="settings-card-action"
              disabled={isSaving || isUnlockingUserId !== null}
              onClick={() => navigate('/dashboard/settings')}
              type="button"
            >
              Back to Settings
            </button>

            <button className="user-management-add" disabled={isLoading || isSaving} type="submit">
              <Save size={16} strokeWidth={2.2} />
              <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="settings-data-card">
        <div className="settings-security-table-header">
          <div>
            <p className="dashboard-card-label">Blocked Accounts</p>
            <h3>Locked sign-in attempts</h3>
          </div>
          <p>
            Accounts blocked after repeated wrong-password attempts will appear here
            until the timer ends or an admin unlocks them.
          </p>
        </div>

        {blockedAccountsError ? (
          <p className="auth-error settings-security-page-message settings-security-table-message">
            {blockedAccountsError}
          </p>
        ) : null}

        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-security-blocked">
            <span>Username</span>
            <span>Email</span>
            <span>Role</span>
            <span>Locked Until</span>
            <span>Last Failed Attempt</span>
            <span>Action</span>
          </div>

          {blockedAccounts.length === 0 ? (
            <p className="settings-data-empty">
              No accounts are currently blocked.
            </p>
          ) : (
            blockedAccounts.map((blockedAccount) => (
              <div
                className="settings-data-row settings-data-row-security-blocked"
                key={blockedAccount.id}
              >
                <span>{blockedAccount.username || `User #${blockedAccount.id}`}</span>
                <span>{blockedAccount.email || 'No email provided'}</span>
                <span>{blockedAccount.role || blockedAccount.status || 'Unassigned'}</span>
                <span>{formatSecurityTimestamp(blockedAccount.locked_until_iso)}</span>
                <span>{formatSecurityTimestamp(blockedAccount.last_failed_at_iso)}</span>
                <div className="settings-action-group">
                  <button
                    className="user-action-button settings-action-unlock"
                    disabled={
                      isLoading || isSaving || isUnlockingUserId === blockedAccount.id
                    }
                    onClick={() => handleUnlockAccount(blockedAccount)}
                    type="button"
                  >
                    <span>
                      {isUnlockingUserId === blockedAccount.id ? 'Unlocking...' : 'Unlock'}
                    </span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </section>
  );
}

function TwoFactorSettingsSection() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadSettings = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/app-settings.php');
        const nextSettings = normalizeSystemSettings({
          ...DEFAULT_SYSTEM_SETTINGS,
          ...(response.data?.settings ?? {}),
        });

        if (isMounted) {
          setFormData(nextSettings);
          storeSystemSettings(nextSettings);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load two-factor authentication settings right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const handleToggleChange = (nextValue) => {
    setFormData((currentValue) => ({
      ...currentValue,
      two_factor_enabled: nextValue,
    }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextSettings = normalizeSystemSettings(formData);

    setIsSaving(true);
    setFormError('');
    setPageError('');

    try {
      const response = await api.put('/app-settings.php', {
        settings: {
          two_factor_enabled: nextSettings.two_factor_enabled,
        },
      });
      const savedSettings = normalizeSystemSettings({
        ...nextSettings,
        ...(response.data?.settings ?? {}),
      });

      setFormData(savedSettings);
      storeSystemSettings(savedSettings);
      await showSuccessToast('Two-factor authentication settings updated');
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, 'Unable to save the two-factor authentication settings right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isTwoFactorEnabled = Number(formData.two_factor_enabled) === 1;

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Two-Factor Authentication</h2>
        </div>
        <p className="dashboard-section-copy">
          Control whether users are required to verify their identity with an email
          code when signing in.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <button
            className="settings-card-action"
            disabled={isLoading || isSaving}
            onClick={() => setRefreshKey((currentValue) => currentValue + 1)}
            type="button"
          >
            <RefreshCw size={16} strokeWidth={2.2} />
            <span>Refresh</span>
          </button>

          <div className="settings-detail-pill">
            <ShieldCheck size={16} strokeWidth={2.2} />
            <span>{isTwoFactorEnabled ? '2FA enabled' : '2FA disabled'}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card settings-security-page-card">
        <form className="settings-security-page-form" onSubmit={handleSubmit}>
          <div className="settings-security-page-fields">
            <div className="settings-security-page-row">
              <div className="settings-security-page-row-copy">
                <span className="settings-security-page-row-title">
                  <ShieldCheck size={18} strokeWidth={2.2} style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
                  Email Two-Factor Authentication
                </span>
                <span className="settings-security-page-row-description">
                  When enabled, all users will receive a 6-digit verification code to their
                  registered email address after entering their credentials. They must enter
                  this code to complete the sign-in process. Turning this off allows direct
                  login after password verification.
                </span>
              </div>

              <div className="settings-captcha-toggle-actions">
                <button
                  className={`settings-filter-chip${isTwoFactorEnabled ? ' is-active' : ''}`}
                  disabled={isLoading || isSaving}
                  onClick={() => handleToggleChange(1)}
                  type="button"
                >
                  On
                </button>
                <button
                  className={`settings-filter-chip${!isTwoFactorEnabled ? ' is-active' : ''}`}
                  disabled={isLoading || isSaving}
                  onClick={() => handleToggleChange(0)}
                  type="button"
                >
                  Off
                </button>
              </div>
            </div>
          </div>

          {formError ? <p className="auth-error settings-security-page-message">{formError}</p> : null}

          <div className="settings-security-page-footer">
            <button
              className="settings-card-action"
              disabled={isSaving}
              onClick={() => navigate('/dashboard/settings')}
              type="button"
            >
              Back to Settings
            </button>

            <button className="user-management-add" disabled={isLoading || isSaving} type="submit">
              <Save size={16} strokeWidth={2.2} />
              <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </section>
    </section>
  );
}

const requestLimitFields = [
  {
    description: 'Default 0 (unlimited). The total number of leave requests the system will accept.',
    id: 'leave-request-limit',
    key: 'leave_request_limit',
    max: 99999,
    min: 0,
    table: 'leave_request',
    title: 'Leave Request Limit',
  },
  {
    description: 'Default 0 (unlimited). The total number of travel orders the system will accept.',
    id: 'travel-order-limit',
    key: 'travel_order_limit',
    max: 99999,
    min: 0,
    table: 'travel_orders',
    title: 'Travel Order Limit',
  },
  {
    description: 'Default 0 (unlimited). The total number of compensatory time-off requests the system will accept.',
    id: 'compensatory-limit',
    key: 'compensatory_limit',
    max: 99999,
    min: 0,
    table: 'compensatory',
    title: 'Compensatory Limit',
  },
  {
    description: 'Default 0 (unlimited). The total number of pass slips the system will accept.',
    id: 'pass-slip-limit',
    key: 'pass_slip_limit',
    max: 99999,
    min: 0,
    table: 'pass_slips',
    title: 'Pass Slip Limit',
  },
];

function pickRequestLimitSettings(settings = {}) {
  return requestLimitFields.reduce((collected, field) => {
    if (settings[field.key] !== undefined) {
      collected[field.key] = settings[field.key];
    }

    return collected;
  }, {});
}

function normalizeRequestLimitFieldInput(fieldKey, rawValue, fallbackValue) {
  const field = requestLimitFields.find((f) => f.key === fieldKey);

  if (!field) {
    return rawValue;
  }

  const parsed = Number.parseInt(rawValue, 10);

  if (!Number.isFinite(parsed)) {
    return fallbackValue ?? field.min;
  }

  return Math.max(field.min, Math.min(field.max, parsed));
}

function MathCaptchaSettingsSection() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(DEFAULT_SYSTEM_SETTINGS);
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadSettings = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/app-settings.php');
        const nextSettings = normalizeSystemSettings({
          ...DEFAULT_SYSTEM_SETTINGS,
          ...(response.data?.settings ?? {}),
        });

        if (isMounted) {
          setFormData(nextSettings);
          storeSystemSettings(nextSettings);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load math captcha settings right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const handleToggleChange = (nextValue) => {
    setFormData((currentValue) => ({
      ...currentValue,
      math_captcha_enabled: nextValue,
    }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextSettings = normalizeSystemSettings(formData);

    setIsSaving(true);
    setFormError('');
    setPageError('');

    try {
      const response = await api.put('/app-settings.php', {
        settings: {
          math_captcha_enabled: nextSettings.math_captcha_enabled,
        },
      });
      const savedSettings = normalizeSystemSettings({
        ...nextSettings,
        ...(response.data?.settings ?? {}),
      });

      setFormData(savedSettings);
      storeSystemSettings(savedSettings);
      await showSuccessToast('Math captcha settings updated');
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, 'Unable to save the math captcha settings right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isCaptchaEnabled = Number(formData.math_captcha_enabled) === 1;

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Math Captcha</h2>
        </div>
        <p className="dashboard-section-copy">
          Control whether the login page requires users to solve the math captcha.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <button
            className="settings-card-action"
            disabled={isLoading || isSaving}
            onClick={() => setRefreshKey((currentValue) => currentValue + 1)}
            type="button"
          >
            <RefreshCw size={16} strokeWidth={2.2} />
            <span>Refresh</span>
          </button>

          <div className="settings-detail-pill">
            <span>{isCaptchaEnabled ? 'Captcha enabled' : 'Captcha disabled'}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card settings-security-page-card">
        <form className="settings-security-page-form" onSubmit={handleSubmit}>
          <div className="settings-security-page-fields">
            <div className="settings-security-page-row">
              <div className="settings-security-page-row-copy">
                <span className="settings-security-page-row-title">Login Math Captcha</span>
                <span className="settings-security-page-row-description">
                  Choose whether users must answer the addition captcha before they can
                  sign in. Turning it off removes the captcha from the login page.
                </span>
              </div>

              <div className="settings-captcha-toggle-actions">
                <button
                  className={`settings-filter-chip${isCaptchaEnabled ? ' is-active' : ''}`}
                  disabled={isLoading || isSaving}
                  onClick={() => handleToggleChange(1)}
                  type="button"
                >
                  On
                </button>
                <button
                  className={`settings-filter-chip${!isCaptchaEnabled ? ' is-active' : ''}`}
                  disabled={isLoading || isSaving}
                  onClick={() => handleToggleChange(0)}
                  type="button"
                >
                  Off
                </button>
              </div>
            </div>
          </div>

          {formError ? <p className="auth-error settings-security-page-message">{formError}</p> : null}

          <div className="settings-security-page-footer">
            <button
              className="settings-card-action"
              disabled={isSaving}
              onClick={() => navigate('/dashboard/settings')}
              type="button"
            >
              Back to Settings
            </button>

            <button className="user-management-add" disabled={isLoading || isSaving} type="submit">
              <Save size={16} strokeWidth={2.2} />
              <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </section>
    </section>
  );
}

function RequestLimitsSettingsSection() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState(() =>
    requestLimitFields.reduce((acc, field) => {
      acc[field.key] = DEFAULT_SYSTEM_SETTINGS[field.key] ?? 0;
      return acc;
    }, {}),
  );
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState('');
  const [currentUsage, setCurrentUsage] = useState({});

  useEffect(() => {
    let isMounted = true;

    const loadSettings = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/app-settings.php');
        const allSettings = response.data?.settings ?? {};
        const limitSettings = {};

        for (const field of requestLimitFields) {
          const raw = allSettings[field.key];
          limitSettings[field.key] =
            raw !== undefined ? Number(raw) : (DEFAULT_SYSTEM_SETTINGS[field.key] ?? 0);
        }

        if (isMounted) {
          setFormData(limitSettings);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(
            getRequestErrorMessage(error, 'Unable to load request limit settings right now.'),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    const loadUsage = async () => {
      try {
        const [leaveRes, travelRes, compRes, passRes] = await Promise.all([
          api.get('/leave-requests.php'),
          api.get('/travel-orders.php'),
          api.get('/compensatory.php'),
          api.get('/pass-slips.php'),
        ]);

        if (isMounted) {
          setCurrentUsage({
            leave_request_limit: Array.isArray(leaveRes.data?.requests) ? leaveRes.data.requests.length : 0,
            travel_order_limit: Array.isArray(travelRes.data?.travelOrders) ? travelRes.data.travelOrders.length : 0,
            compensatory_limit: Array.isArray(compRes.data?.compensatoryRequests) ? compRes.data.compensatoryRequests.length : 0,
            pass_slip_limit: Array.isArray(passRes.data?.passSlips) ? passRes.data.passSlips.length : 0,
          });
        }
      } catch {
        // Non-critical, just won't show usage
      }
    };

    loadSettings();
    loadUsage();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleFieldChange = (fieldKey) => (event) => {
    setFormData((current) => ({
      ...current,
      [fieldKey]: event.target.value,
    }));
    setFormError('');
  };

  const handleFieldBlur = (fieldKey) => () => {
    setFormData((current) => ({
      ...current,
      [fieldKey]: normalizeRequestLimitFieldInput(
        fieldKey,
        current[fieldKey],
        DEFAULT_SYSTEM_SETTINGS[fieldKey] ?? 0,
      ),
    }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const normalizedData = {};

    for (const field of requestLimitFields) {
      normalizedData[field.key] = normalizeRequestLimitFieldInput(
        field.key,
        formData[field.key],
        DEFAULT_SYSTEM_SETTINGS[field.key] ?? 0,
      );
    }

    setIsSaving(true);
    setFormError('');
    setPageError('');

    try {
      const response = await api.put('/app-settings.php', {
        settings: pickRequestLimitSettings(normalizedData),
      });
      const savedSettings = response.data?.settings ?? {};
      const updatedLimits = {};

      for (const field of requestLimitFields) {
        updatedLimits[field.key] =
          savedSettings[field.key] !== undefined
            ? Number(savedSettings[field.key])
            : normalizedData[field.key];
      }

      setFormData(updatedLimits);
      await showSuccessToast('Request limits updated');
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, 'Unable to save the request limits right now.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Request Limits</h2>
        </div>
        <p className="dashboard-section-copy">
          Set the maximum number of requests allowed for each request type. Enter
          0 to allow unlimited requests.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <div className="settings-detail-pill">
            <Gauge size={16} strokeWidth={2.2} />
            <span>4 request types</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card settings-security-page-card">
        <form className="settings-security-page-form" onSubmit={handleSubmit}>
          <div className="settings-security-page-fields">
            {requestLimitFields.map((field) => {
              const usage = currentUsage[field.key];
              const limitValue = Number(formData[field.key]) || 0;
              const usageLabel =
                usage !== undefined
                  ? limitValue > 0
                    ? `${usage} / ${limitValue} used`
                    : `${usage} filed (no limit)`
                  : null;

              return (
                <label className="settings-security-page-row" htmlFor={field.id} key={field.key}>
                  <div className="settings-security-page-row-copy">
                    <span className="settings-security-page-row-title">{field.title}</span>
                    <span className="settings-security-page-row-description">
                      {field.description}
                    </span>
                    {usageLabel ? (
                      <span
                        className="settings-security-page-row-description"
                        style={{
                          color: limitValue > 0 && usage >= limitValue ? '#ef4444' : '#16a34a',
                          fontWeight: 600,
                          marginTop: '0.25rem',
                        }}
                      >
                        {usageLabel}
                      </span>
                    ) : null}
                  </div>

                  <input
                    disabled={isLoading || isSaving}
                    id={field.id}
                    inputMode="numeric"
                    max={field.max}
                    min={field.min}
                    onBlur={handleFieldBlur(field.key)}
                    onChange={handleFieldChange(field.key)}
                    step="1"
                    type="number"
                    value={formData[field.key]}
                  />
                </label>
              );
            })}
          </div>

          {formError ? <p className="auth-error settings-security-page-message">{formError}</p> : null}

          <div className="settings-security-page-footer">
            <button
              className="settings-card-action"
              disabled={isSaving}
              onClick={() => navigate('/dashboard/settings')}
              type="button"
            >
              Back to Settings
            </button>

            <button className="user-management-add" disabled={isLoading || isSaving} type="submit">
              <Save size={16} strokeWidth={2.2} />
              <span>{isSaving ? 'Saving...' : 'Save Limits'}</span>
            </button>
          </div>
        </form>
      </section>
    </section>
  );
}

const backupFrequencyOptions = [
  { label: 'Daily', value: 'daily' },
  { label: 'Weekly', value: 'weekly' },
  { label: 'Monthly', value: 'monthly' },
];

const backupRetentionOptions = [
  { label: 'Keep all backups', value: 0 },
  { label: 'Keep last 7 backups', value: 7 },
  { label: 'Keep last 30 backups', value: 30 },
  { label: 'Keep last 90 backups', value: 90 },
];

function normalizeAvailableBackupTables(tables = []) {
  return Array.isArray(tables)
    ? tables
        .map((tableEntry) => ({
            category: tableEntry.category || 'Other Data',
            count: Number(tableEntry.count ?? 0),
            description: tableEntry.description || 'Included database records.',
            label: tableEntry.label || tableEntry.table || 'Unknown table',
            table: tableEntry.table || '',
          }))
        .filter((tableEntry) => tableEntry.table)
    : [];
}

function pickBackupScheduleSettings(settings = {}) {
  return {
    backup_auto_enabled:
      settings.backup_auto_enabled ?? DEFAULT_SYSTEM_SETTINGS.backup_auto_enabled,
    backup_frequency: settings.backup_frequency ?? DEFAULT_SYSTEM_SETTINGS.backup_frequency,
    backup_retention_count:
      settings.backup_retention_count ?? DEFAULT_SYSTEM_SETTINGS.backup_retention_count,
    backup_schedule_time:
      settings.backup_schedule_time ?? DEFAULT_SYSTEM_SETTINGS.backup_schedule_time,
    backup_scope_tables:
      settings.backup_scope_tables ?? DEFAULT_SYSTEM_SETTINGS.backup_scope_tables,
  };
}

function parseBackupScopeTables(value) {
  const normalizedValue = String(value ?? '').trim().toLowerCase();

  if (!normalizedValue || normalizedValue === 'all') {
    return [];
  }

  return Array.from(
    new Set(
      String(value ?? '')
        .split(',')
        .map((tableName) => tableName.trim())
        .filter((tableName) => /^[A-Za-z0-9_]+$/.test(tableName)),
    ),
  );
}

function resolveSelectedBackupTables(scopeValue, availableTables = []) {
  const availableTableNames = availableTables.map((tableEntry) => tableEntry.table);
  const scopedTables = parseBackupScopeTables(scopeValue);

  if (!availableTableNames.length) {
    return [];
  }

  if (!scopedTables.length) {
    return availableTableNames;
  }

  return availableTableNames.filter((tableName) => scopedTables.includes(tableName));
}

function encodeBackupScopeTables(selectedTables = [], availableTables = []) {
  const availableTableNames = availableTables.map((tableEntry) => tableEntry.table);
  const selectedTableNames = availableTableNames.filter((tableName) =>
    selectedTables.includes(tableName),
  );

  if (!selectedTableNames.length) {
    return '';
  }

  if (selectedTableNames.length === availableTableNames.length) {
    return 'all';
  }

  return selectedTableNames.join(',');
}

function formatBackupDate(value) {
  if (!value) {
    return 'Not available';
  }

  const timestamp = new Date(value);

  if (Number.isNaN(timestamp.getTime())) {
    return 'Not available';
  }

  return timestamp.toLocaleDateString('en-PH', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatBackupTime(value) {
  if (!value) {
    return 'Not available';
  }

  const timestamp = new Date(value);

  if (Number.isNaN(timestamp.getTime())) {
    return 'Not available';
  }

  return timestamp.toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatBackupFileSize(bytes) {
  const normalizedBytes = Number(bytes);

  if (!Number.isFinite(normalizedBytes) || normalizedBytes <= 0) {
    return '-';
  }

  if (normalizedBytes < 1024) {
    return `${normalizedBytes} B`;
  }

  if (normalizedBytes < 1024 * 1024) {
    return `${(normalizedBytes / 1024).toFixed(1)} KB`;
  }

  return `${(normalizedBytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatBackupTypeLabel(type) {
  const normalizedType = String(type ?? '').trim().toLowerCase();

  if (normalizedType === 'imported') {
    return 'Imported';
  }

  if (normalizedType === 'scheduled') {
    return 'Scheduled';
  }

  return 'Manual';
}

function formatBackupFormatLabel(format) {
  return String(format ?? '').trim().toLowerCase() === 'json' ? 'Legacy JSON' : 'SQL';
}

function formatBackupKindLabel(type, format) {
  return `${formatBackupTypeLabel(type)} • ${formatBackupFormatLabel(format)}`;
}

function formatBackupScopeCountLabel(value) {
  const totalTables = Number(value ?? 0);

  if (!Number.isFinite(totalTables) || totalTables <= 0) {
    return 'Unknown scope';
  }

  return `${totalTables} table${totalTables === 1 ? '' : 's'}`;
}

function formatBackupScopePreview(backupEntry) {
  const includedTables = Array.isArray(backupEntry?.included_tables)
    ? backupEntry.included_tables
    : [];

  if (!includedTables.length) {
    return formatBackupScopeCountLabel(backupEntry?.table_count ?? 0);
  }

  if (includedTables.length === 1) {
    return includedTables[0];
  }

  const previewLabels = includedTables.slice(0, 2).join(', ');
  return includedTables.length > 2
    ? `${previewLabels} +${includedTables.length - 2}`
    : previewLabels;
}

function normalizeBackupStatus(value) {
  const normalizedValue = String(value ?? '')
    .trim()
    .toLowerCase();

  if (['success', 'failed', 'in_progress'].includes(normalizedValue)) {
    return normalizedValue;
  }

  return 'success';
}

function getBackupStatusLabel(status) {
  if (status === 'failed') {
    return 'Failed';
  }

  if (status === 'in_progress') {
    return 'In Progress';
  }

  return 'Success';
}

function groupBackupTablesByCategory(availableTables = [], searchValue = '') {
  const normalizedSearchValue = searchValue.trim().toLowerCase();

  return availableTables.reduce((groupedTables, tableEntry) => {
    const matchesSearch =
      !normalizedSearchValue ||
      tableEntry.label.toLowerCase().includes(normalizedSearchValue) ||
      tableEntry.table.toLowerCase().includes(normalizedSearchValue) ||
      tableEntry.description.toLowerCase().includes(normalizedSearchValue);

    if (!matchesSearch) {
      return groupedTables;
    }

    if (!groupedTables[tableEntry.category]) {
      groupedTables[tableEntry.category] = [];
    }

    groupedTables[tableEntry.category].push(tableEntry);
    return groupedTables;
  }, {});
}

function triggerBackupDownload(sqlText, fileName) {
  if (!sqlText) {
    throw new Error('Backup data is missing.');
  }

  const blob = new Blob([sqlText], {
    type: 'application/sql',
  });
  const downloadUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = downloadUrl;
  anchor.download = fileName;
  anchor.click();
  window.URL.revokeObjectURL(downloadUrl);
}

function BackupHistoryActionButton({
  actionClassName = '',
  ariaLabel,
  disabled = false,
  icon: Icon,
  onClick,
  tooltip,
}) {
  const nextTooltip = tooltip || ariaLabel;

  return (
    <span className="request-action-tooltip-shell" data-tooltip={nextTooltip}>
      <button
        aria-label={ariaLabel}
        className={`request-action-button request-table-action-button settings-backup-action-button ${actionClassName}`.trim()}
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <Icon size={16} strokeWidth={2.2} />
      </button>
    </span>
  );
}

function BackupDataSettingsSection() {
  const navigate = useNavigate();
  const [availableTables, setAvailableTables] = useState([]);
  const [backupHistory, setBackupHistory] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedTables, setSelectedTables] = useState([]);
  const [scheduleForm, setScheduleForm] = useState(() =>
    pickBackupScheduleSettings(DEFAULT_SYSTEM_SETTINGS),
  );
  const [tableSearch, setTableSearch] = useState('');
  const [activeHistoryAction, setActiveHistoryAction] = useState({
    id: null,
    type: '',
  });
  const [isDownloading, setIsDownloading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [pageError, setPageError] = useState('');

  const loadBackupData = async () => {
    setIsLoading(true);
    setPageError('');

    try {
      const [backupResponse, settingsResponse] = await Promise.all([
        api.get('/backup-data.php'),
        api.get('/app-settings.php'),
      ]);
      const nextAvailableTables = normalizeAvailableBackupTables(
        backupResponse.data?.available_tables,
      );
      const nextSettings = normalizeSystemSettings({
        ...DEFAULT_SYSTEM_SETTINGS,
        ...(settingsResponse.data?.settings ?? {}),
      });

      setAvailableTables(nextAvailableTables);
      setBackupHistory(Array.isArray(backupResponse.data?.history) ? backupResponse.data.history : []);
      setScheduleForm(pickBackupScheduleSettings(nextSettings));
      setSelectedTables(
        resolveSelectedBackupTables(nextSettings.backup_scope_tables, nextAvailableTables),
      );
      storeSystemSettings(nextSettings);
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to load backup data right now.'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadBackupData();
  }, []);

  const totalRecords = useMemo(
    () =>
      availableTables.reduce(
        (runningTotal, tableEntry) => runningTotal + Number(tableEntry.count ?? 0),
        0,
      ),
    [availableTables],
  );

  const latestBackup = useMemo(() => backupHistory[0] ?? null, [backupHistory]);
  const selectedTableSet = useMemo(() => new Set(selectedTables), [selectedTables]);
  const selectedRecordCount = useMemo(
    () =>
      availableTables.reduce(
        (runningTotal, tableEntry) =>
          runningTotal +
          (selectedTableSet.has(tableEntry.table) ? Number(tableEntry.count ?? 0) : 0),
        0,
      ),
    [availableTables, selectedTableSet],
  );
  const groupedBackupTables = useMemo(
    () => groupBackupTablesByCategory(availableTables, tableSearch),
    [availableTables, tableSearch],
  );
  const groupedBackupTableEntries = useMemo(
    () => Object.entries(groupedBackupTables),
    [groupedBackupTables],
  );
  const savedScopeTables = useMemo(
    () => resolveSelectedBackupTables(scheduleForm.backup_scope_tables, availableTables),
    [availableTables, scheduleForm.backup_scope_tables],
  );
  const isHistoryActionBusy = activeHistoryAction.id !== null;
  const isBackupScheduleEnabled = Number(scheduleForm.backup_auto_enabled) === 1;

  const handleScheduleFieldChange = (fieldName) => (event) => {
    const nextValue =
      fieldName === 'backup_auto_enabled'
        ? (event.target.checked ? 1 : 0)
        : event.target.value;

    setScheduleForm((currentValue) => ({
      ...currentValue,
      [fieldName]:
        fieldName === 'backup_retention_count' ? Number.parseInt(nextValue, 10) : nextValue,
    }));
    setPageError('');
  };

  const handleFrequencyChange = (nextFrequency) => {
    setScheduleForm((currentValue) => ({
      ...currentValue,
      backup_frequency: nextFrequency,
    }));
    setPageError('');
  };

  const handleToggleTableSelection = (tableName) => {
    setSelectedTables((currentTables) =>
      currentTables.includes(tableName)
        ? currentTables.filter((currentTableName) => currentTableName !== tableName)
        : [...currentTables, tableName],
    );
    setPageError('');
  };

  const handleSelectAllTables = () => {
    setSelectedTables(availableTables.map((tableEntry) => tableEntry.table));
    setPageError('');
  };

  const handleClearTables = () => {
    setSelectedTables([]);
    setPageError('');
  };

  const handleResetScope = () => {
    setSelectedTables(savedScopeTables);
    setPageError('');
  };

  const handleSaveSchedule = async (event) => {
    event.preventDefault();

    const encodedScopeTables = encodeBackupScopeTables(selectedTables, availableTables);

    if (!encodedScopeTables) {
      setPageError('Select at least one table before saving the backup configuration.');
      return;
    }

    const normalizedSettings = normalizeSystemSettings({
      ...DEFAULT_SYSTEM_SETTINGS,
      ...scheduleForm,
      backup_scope_tables: encodedScopeTables,
    });

    setIsSavingSchedule(true);
    setPageError('');

    try {
      const response = await api.put('/app-settings.php', {
        settings: pickBackupScheduleSettings(normalizedSettings),
      });
      const savedSettings = normalizeSystemSettings({
        ...DEFAULT_SYSTEM_SETTINGS,
        ...(response.data?.settings ?? {}),
      });
      setScheduleForm(pickBackupScheduleSettings(savedSettings));
      setSelectedTables(
        resolveSelectedBackupTables(savedSettings.backup_scope_tables, availableTables),
      );
      storeSystemSettings(savedSettings);
      await showSuccessToast('Backup plan updated');
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, 'Unable to save the backup configuration right now.'),
      );
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleCreateBackupNow = async () => {
    const encodedScopeTables = encodeBackupScopeTables(selectedTables, availableTables);

    if (!encodedScopeTables) {
      setPageError('Select at least one table before creating a SQL backup.');
      return;
    }

    setIsDownloading(true);
    setPageError('');

    try {
      const response = await api.get('/backup-data.php', {
        params: {
          action: 'download',
          tables: encodedScopeTables,
        },
      });
      triggerBackupDownload(
        response.data?.sql ?? '',
        response.data?.fileName ?? 'hris-sql-backup.sql',
      );
      await showSuccessToast('SQL backup created');
      await loadBackupData();
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to create a SQL backup right now.'));
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadHistoryBackup = async (historyItem) => {
    setActiveHistoryAction({
      id: historyItem.id,
      type: 'download',
    });
    setPageError('');

    try {
      const response = await api.get(`/backup-data.php?action=download&id=${historyItem.id}`);
      triggerBackupDownload(
        response.data?.sql ?? '',
        response.data?.fileName ?? historyItem.backup_name ?? 'hris-sql-backup.sql',
      );
      await showSuccessToast('Backup downloaded');
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to download this backup right now.'));
    } finally {
      setActiveHistoryAction({
        id: null,
        type: '',
      });
    }
  };

  const handleRestoreBackup = async () => {
    if (!selectedFile) {
      setPageError('Please choose a SQL backup file before restoring.');
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#c73756',
      confirmButtonText: 'Restore backup',
      icon: 'warning',
      showCancelButton: true,
      text: 'This will execute the SQL statements in the selected file and overwrite the tables included in that backup.',
      title: 'Restore SQL backup?',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setIsRestoring(true);
    setPageError('');

    try {
      const fileContents = await selectedFile.text();
      await api.post('/backup-data.php?action=restore', {
        fileName: selectedFile.name,
        sql: fileContents,
      });
      setSelectedFile(null);
      await showSuccessToast('SQL backup restored');
      await loadBackupData();
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to restore the SQL backup right now.'));
    } finally {
      setIsRestoring(false);
    }
  };

  const handleRestoreHistoryBackup = async (historyItem) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#c73756',
      confirmButtonText: 'Restore backup',
      icon: 'warning',
      showCancelButton: true,
      text: `This will restore the tables stored in ${historyItem.backup_name}.`,
      title: 'Restore this SQL backup?',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setActiveHistoryAction({
      id: historyItem.id,
      type: 'restore',
    });
    setPageError('');

    try {
      await api.post('/backup-data.php?action=restore', {
        archiveId: historyItem.id,
      });
      await showSuccessToast('Backup restored');
      await loadBackupData();
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to restore this backup right now.'));
    } finally {
      setActiveHistoryAction({
        id: null,
        type: '',
      });
    }
  };

  const handleDeleteHistoryBackup = async (historyItem) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#c73756',
      confirmButtonText: 'Delete backup',
      icon: 'warning',
      showCancelButton: true,
      text: `This will permanently remove ${historyItem.backup_name} from backup history.`,
      title: 'Delete stored backup?',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setActiveHistoryAction({
      id: historyItem.id,
      type: 'delete',
    });
    setPageError('');

    try {
      await api.post('/backup-data.php?action=delete', {
        archiveId: historyItem.id,
      });
      await showSuccessToast('Backup deleted');
      await loadBackupData();
    } catch (error) {
      setPageError(getRequestErrorMessage(error, 'Unable to delete this backup right now.'));
    } finally {
      setActiveHistoryAction({
        id: null,
        type: '',
      });
    }
  };

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Backup &amp; Data</h2>
        </div>
        <p className="dashboard-section-copy">
          Build SQL-only backups, choose exactly which tables to include, and keep a
          clean restore history for your HRIS data.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <button
            className="settings-card-action"
            disabled={isLoading || isSavingSchedule || isDownloading || isRestoring}
            onClick={loadBackupData}
            type="button"
          >
            <RefreshCw size={16} strokeWidth={2.2} />
            <span>Refresh</span>
          </button>

          <div className="settings-detail-pill">
            <Database size={16} strokeWidth={2.2} />
            <span>{`${totalRecords} SQL records`}</span>
          </div>

          <div className="settings-detail-pill">
            <Archive size={16} strokeWidth={2.2} />
            <span>{`${backupHistory.length} saved backups`}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <div className="settings-backup-overview-grid">
        <article className="settings-backup-overview-card">
          <span className="settings-backup-overview-label">Backup format</span>
          <strong>SQL only</strong>
          <p>Each download contains SQL delete and insert statements for the selected tables.</p>
        </article>

        <article className="settings-backup-overview-card">
          <span className="settings-backup-overview-label">Selected scope</span>
          <strong>{formatBackupScopeCountLabel(selectedTables.length)}</strong>
          <p>{`${selectedRecordCount} records will be included using the current table selection.`}</p>
        </article>

        <article className="settings-backup-overview-card">
          <span className="settings-backup-overview-label">Last backup</span>
          <strong>
            {latestBackup ? formatSecurityTimestamp(latestBackup.created_at) : 'No backups yet'}
          </strong>
          <p>
            {latestBackup
              ? formatBackupKindLabel(latestBackup.backup_type, latestBackup.backup_format)
              : 'Create your first SQL snapshot when ready.'}
          </p>
        </article>
      </div>

      <div className="settings-backup-grid settings-backup-grid-redesign">
        <section className="settings-data-card settings-backup-card settings-backup-card-scope">
          <div className="settings-backup-card-header">
            <div>
              <p className="dashboard-card-label">Backup Plan</p>
              <h3>Backup plan and scope</h3>
            </div>
            <p>
              Save your preferred SQL backup timing and choose which tables belong
              to the default backup scope.
            </p>
          </div>

          <form className="settings-backup-form" onSubmit={handleSaveSchedule}>
            <div className="settings-backup-toggle-row">
              <div className="settings-backup-toggle-copy">
                <strong>Automatic backup preference</strong>
                <span>
                  {isBackupScheduleEnabled
                    ? 'Your preferred SQL backup schedule is enabled.'
                    : 'Manual SQL backups stay available even when schedule preference is off.'}
                </span>
              </div>

              <label className="settings-backup-switch">
                <input
                  checked={isBackupScheduleEnabled}
                  onChange={handleScheduleFieldChange('backup_auto_enabled')}
                  type="checkbox"
                />
                <span className="settings-backup-switch-track" />
              </label>
            </div>

            <div className="settings-backup-form-grid">
              <div className="settings-backup-field">
                <span className="settings-backup-field-label">Frequency</span>
                <div className="settings-backup-frequency-group" role="group">
                  {backupFrequencyOptions.map((option) => (
                    <button
                      className={`settings-filter-chip settings-backup-frequency-chip${scheduleForm.backup_frequency === option.value ? ' is-active' : ''}`}
                      disabled={!isBackupScheduleEnabled || isSavingSchedule}
                      key={option.value}
                      onClick={() => handleFrequencyChange(option.value)}
                      type="button"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="settings-backup-field" htmlFor="backup-schedule-time">
                <span className="settings-backup-field-label">Scheduled Time</span>
                <input
                  className="settings-backup-input"
                  disabled={!isBackupScheduleEnabled || isSavingSchedule}
                  id="backup-schedule-time"
                  onChange={handleScheduleFieldChange('backup_schedule_time')}
                  type="time"
                  value={scheduleForm.backup_schedule_time}
                />
              </label>

              <label className="settings-backup-field" htmlFor="backup-retention-count">
                <span className="settings-backup-field-label">Retention</span>
                <select
                  className="settings-backup-input"
                  disabled={isSavingSchedule}
                  id="backup-retention-count"
                  onChange={handleScheduleFieldChange('backup_retention_count')}
                  value={scheduleForm.backup_retention_count}
                >
                  {backupRetentionOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="settings-backup-sql-note">
              <strong>SQL backup output</strong>
              <p>
                JSON export is no longer used here. Backup files are now generated as
                SQL so you can back up only the tables you selected below.
              </p>
            </div>

            <div className="settings-backup-scope-card">
              <div className="settings-backup-scope-header">
                <div>
                  <span className="settings-backup-field-label">Backup Scope</span>
                  <h4>Choose the tables to include</h4>
                </div>
                <p>
                  The selected scope is saved as the default selection for manual
                  SQL downloads and future automated runs.
                </p>
              </div>

              <div className="settings-backup-scope-toolbar">
                <label
                  className="user-management-search settings-backup-scope-search"
                  htmlFor="backup-table-search"
                >
                  <Search size={16} strokeWidth={2.2} />
                  <input
                    id="backup-table-search"
                    onChange={(event) => setTableSearch(event.target.value)}
                    placeholder="Search tables, labels, or descriptions"
                    value={tableSearch}
                  />
                </label>

                <div className="settings-backup-scope-actions">
                  <button
                    className="settings-filter-chip"
                    disabled={!availableTables.length}
                    onClick={handleSelectAllTables}
                    type="button"
                  >
                    Select all
                  </button>
                  <button
                    className="settings-filter-chip"
                    disabled={!selectedTables.length}
                    onClick={handleClearTables}
                    type="button"
                  >
                    Clear all
                  </button>
                  <button
                    className="settings-filter-chip"
                    disabled={!availableTables.length}
                    onClick={handleResetScope}
                    type="button"
                  >
                    Reset saved scope
                  </button>
                </div>
              </div>

              <div className="settings-backup-scope-summary">
                <div className="settings-backup-scope-pill">
                  <Gauge size={16} strokeWidth={2.2} />
                  <span>{`${selectedTables.length} selected table${selectedTables.length === 1 ? '' : 's'}`}</span>
                </div>

                <div className="settings-backup-scope-pill">
                  <Database size={16} strokeWidth={2.2} />
                  <span>{`${selectedRecordCount} records in scope`}</span>
                </div>
              </div>

              <div className="settings-backup-scope-groups">
                {groupedBackupTableEntries.length === 0 ? (
                  <div className="settings-data-empty">
                    No backup tables match the current search.
                  </div>
                ) : (
                  groupedBackupTableEntries.map(([category, tableEntries]) => (
                    <section className="settings-backup-scope-group" key={category}>
                      <div className="settings-backup-scope-group-header">
                        <div>
                          <span className="settings-backup-field-label">{category}</span>
                          <h5>{`${tableEntries.length} table${tableEntries.length === 1 ? '' : 's'}`}</h5>
                        </div>
                        <p>
                          {`${tableEntries.filter((tableEntry) => selectedTableSet.has(tableEntry.table)).length} selected in this group`}
                        </p>
                      </div>

                      <div className="settings-backup-table-list">
                        {tableEntries.map((tableEntry) => (
                          <label className="settings-backup-table-option" key={tableEntry.table}>
                            <input
                              checked={selectedTableSet.has(tableEntry.table)}
                              onChange={() => handleToggleTableSelection(tableEntry.table)}
                              type="checkbox"
                            />

                            <div className="settings-backup-table-copy">
                              <div className="settings-backup-table-head">
                                <strong>{tableEntry.label}</strong>
                                <span>{tableEntry.table}</span>
                              </div>
                              <p>{tableEntry.description}</p>
                            </div>

                            <div className="settings-backup-table-meta">
                              <span>{`${tableEntry.count} row${tableEntry.count === 1 ? '' : 's'}`}</span>
                            </div>
                          </label>
                        ))}
                      </div>
                    </section>
                  ))
                )}
              </div>
            </div>

            <div className="settings-backup-form-actions">
              <button
                className="user-management-add"
                disabled={isLoading || isSavingSchedule}
                type="submit"
              >
                <Save size={16} strokeWidth={2.2} />
                <span>{isSavingSchedule ? 'Saving...' : 'Save Backup Plan'}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="settings-data-card settings-backup-card settings-backup-card-primary">
          <div className="settings-backup-card-header">
            <div>
              <p className="dashboard-card-label">Manual SQL Backup</p>
              <h3>Create and restore SQL files</h3>
            </div>
            <p>
              Download the currently selected SQL scope right away, then restore a
              stored snapshot or an uploaded `.sql` file when needed.
            </p>
          </div>

          <div className="settings-backup-manual-stats settings-backup-manual-stats-redesign">
            <div className="settings-backup-stat">
              <span>Last backup</span>
              <strong>
                {latestBackup ? formatSecurityTimestamp(latestBackup.created_at) : 'No backups yet'}
              </strong>
            </div>

            <div className="settings-backup-stat">
              <span>Current scope</span>
              <strong>
                {selectedTables.length
                  ? formatBackupScopeCountLabel(selectedTables.length)
                  : 'No tables selected'}
              </strong>
            </div>

            <div className="settings-backup-stat">
              <span>Retention policy</span>
              <strong>
                {Number(scheduleForm.backup_retention_count) > 0
                  ? `Last ${scheduleForm.backup_retention_count} backups`
                  : 'Keep all backups'}
              </strong>
            </div>
          </div>

          <div className="settings-backup-sql-callout">
            <strong>What the SQL file contains</strong>
            <p>
              The generated file clears only the selected tables, then re-inserts
              their current records using SQL statements.
            </p>
          </div>

          <div className="settings-backup-manual-actions">
            <button
              className="user-management-add"
              disabled={isLoading || isDownloading || isRestoring || isHistoryActionBusy}
              onClick={handleCreateBackupNow}
              type="button"
            >
              <Download size={16} strokeWidth={2.2} />
              <span>{isDownloading ? 'Creating...' : 'Download SQL Backup'}</span>
            </button>
          </div>

          <div className="settings-backup-upload-panel">
            <div className="settings-backup-upload-copy">
              <strong>Restore from uploaded SQL file</strong>
              <p>
                {selectedFile
                  ? selectedFile.name
                  : 'Choose a local `.sql` backup file and restore the tables included in that file.'}
              </p>
            </div>

            <div className="settings-backup-upload-actions">
              <label className="settings-file-picker settings-backup-upload-trigger">
                <FileUp size={16} strokeWidth={2.2} />
                <span>{selectedFile ? 'Change file' : 'Choose file'}</span>
                <input
                  accept=".sql,text/plain,application/sql"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
                  type="file"
                />
              </label>

              <button
                className="settings-card-action"
                disabled={!selectedFile || isDownloading || isRestoring || isHistoryActionBusy}
                onClick={handleRestoreBackup}
                type="button"
              >
                <HardDriveDownload size={16} strokeWidth={2.2} />
                <span>{isRestoring ? 'Restoring...' : 'Restore SQL File'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <section className="settings-data-card settings-backup-history-card">
        <div className="settings-backup-card-header settings-backup-table-header">
          <div>
            <p className="dashboard-card-label">Backup History</p>
            <h3>Stored backup files</h3>
          </div>
          <p>
            Review every saved SQL backup and use the quick actions to download,
            restore, or delete it.
          </p>
        </div>

        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-backup-history settings-data-row-backup-history-redesign">
            <span>Created</span>
            <span>Backup File</span>
            <span>Scope</span>
            <span>Kind</span>
            <span>File Size</span>
            <span>Status</span>
            <span>Actions</span>
          </div>

          {isLoading ? (
            <div className="settings-data-empty">Loading backup history...</div>
          ) : backupHistory.length === 0 ? (
            <div className="settings-data-empty">No backups have been created yet.</div>
          ) : (
            backupHistory.map((historyItem) => {
              const isActiveRow = activeHistoryAction.id === historyItem.id;
              const rowStatus =
                isActiveRow && ['restore', 'delete'].includes(activeHistoryAction.type)
                  ? 'in_progress'
                  : normalizeBackupStatus(historyItem.status);

              return (
                <div
                  className="settings-data-row settings-data-row-backup-history settings-backup-history-item settings-backup-history-item-redesign"
                  key={historyItem.id}
                >
                  <span data-label="Created">
                    {`${formatBackupDate(historyItem.created_at)} • ${formatBackupTime(historyItem.created_at)}`}
                  </span>
                  <span data-label="Backup File">{historyItem.backup_name}</span>
                  <span data-label="Scope" className="settings-backup-history-scope">
                    <strong>{formatBackupScopeCountLabel(historyItem.table_count)}</strong>
                    <small>{formatBackupScopePreview(historyItem)}</small>
                  </span>
                  <span data-label="Kind">
                    {formatBackupKindLabel(
                      historyItem.backup_type,
                      historyItem.backup_format,
                    )}
                  </span>
                  <span data-label="File Size">
                    {formatBackupFileSize(historyItem.file_size_bytes)}
                  </span>
                  <span data-label="Status">
                    <span className={`settings-backup-status-badge is-${rowStatus}`}>
                      {getBackupStatusLabel(rowStatus)}
                    </span>
                  </span>
                  <span data-label="Actions">
                    <div className="settings-backup-history-actions">
                      <BackupHistoryActionButton
                        actionClassName="settings-backup-action-download"
                        ariaLabel={`Download ${historyItem.backup_name}`}
                        disabled={isDownloading || isRestoring || isHistoryActionBusy}
                        icon={Download}
                        onClick={() => handleDownloadHistoryBackup(historyItem)}
                        tooltip="Download backup"
                      />
                      <BackupHistoryActionButton
                        actionClassName="settings-backup-action-restore"
                        ariaLabel={`Restore ${historyItem.backup_name}`}
                        disabled={isDownloading || isRestoring || isHistoryActionBusy}
                        icon={History}
                        onClick={() => handleRestoreHistoryBackup(historyItem)}
                        tooltip="Restore backup"
                      />
                      <BackupHistoryActionButton
                        actionClassName="settings-backup-action-delete"
                        ariaLabel={`Delete ${historyItem.backup_name}`}
                        disabled={isDownloading || isRestoring || isHistoryActionBusy}
                        icon={Trash2}
                        onClick={() => handleDeleteHistoryBackup(historyItem)}
                        tooltip="Delete backup"
                      />
                    </div>
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </section>
  );
}

function AuditLogsSettingsSection() {
  const navigate = useNavigate();
  const [auditLogs, setAuditLogs] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchValue, setSearchValue] = useState('');
  const [summary, setSummary] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadAuditLogs = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const response = await api.get('/audit-logs.php');

        if (isMounted) {
          setAuditLogs(Array.isArray(response.data?.logs) ? response.data.logs : []);
          setSummary(Array.isArray(response.data?.summary) ? response.data.summary : []);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(getRequestErrorMessage(error, 'Unable to load audit logs right now.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAuditLogs();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredLogs = useMemo(() => {
    const normalizedSearchValue = searchValue.trim().toLowerCase();

    return auditLogs.filter((log) => {
      const matchesCategory =
        categoryFilter === 'all' || log.category === categoryFilter;
      const matchesSearch =
        normalizedSearchValue === '' ||
        String(log.summary ?? '').toLowerCase().includes(normalizedSearchValue) ||
        String(log.actor_name ?? '').toLowerCase().includes(normalizedSearchValue) ||
        String(log.entity_type ?? '').toLowerCase().includes(normalizedSearchValue);

      return matchesCategory && matchesSearch;
    });
  }, [auditLogs, categoryFilter, searchValue]);

  return (
    <section className="settings-detail-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Settings</p>
          <h2>Audit Logs</h2>
        </div>
        <p className="dashboard-section-copy">
          Review recent authentication, settings, and backup activity to track
          operational changes across the system.
        </p>
      </div>

      <div className="settings-detail-toolbar">
        <button
          className="settings-card-action"
          onClick={() => navigate('/dashboard/settings')}
          type="button"
        >
          <ArrowLeft size={16} strokeWidth={2.2} />
          <span>Back to Settings</span>
        </button>

        <div className="settings-detail-actions">
          <div className="settings-detail-pill">
            <History size={16} strokeWidth={2.2} />
            <span>{`${auditLogs.length} recent logs`}</span>
          </div>
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="settings-data-card settings-filter-card">
        <div className="settings-audit-toolbar">
          <label className="user-management-search settings-audit-search" htmlFor="audit-search">
            <Search size={16} strokeWidth={2.2} />
            <input
              id="audit-search"
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search summary, actor, or entity"
              value={searchValue}
            />
          </label>

          <div className="settings-audit-filters">
            <button
              className={`settings-filter-chip${categoryFilter === 'all' ? ' is-active' : ''}`}
              onClick={() => setCategoryFilter('all')}
              type="button"
            >
              All
            </button>
            {summary.map((summaryItem) => (
              <button
                className={`settings-filter-chip${
                  categoryFilter === summaryItem.category ? ' is-active' : ''
                }`}
                key={summaryItem.category}
                onClick={() => setCategoryFilter(summaryItem.category)}
                type="button"
              >
                {`${summaryItem.category} (${summaryItem.total})`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="settings-data-card">
        <div className="settings-data-table">
          <div className="settings-data-row settings-data-row-head settings-data-row-audit">
            <span>When</span>
            <span>Category</span>
            <span>Summary</span>
            <span>Actor</span>
            <span>Entity</span>
            <span>Action</span>
          </div>

          {isLoading ? (
            <div className="settings-data-empty">Loading audit logs...</div>
          ) : filteredLogs.length === 0 ? (
            <div className="settings-data-empty">No audit logs match the current filters.</div>
          ) : (
            filteredLogs.map((log) => (
              <div className="settings-data-row settings-data-row-audit" key={log.id}>
                <span>{new Date(log.created_at).toLocaleString('en-PH')}</span>
                <span>{log.category}</span>
                <span>{log.summary}</span>
                <span>
                  {log.actor_name
                    ? `${log.actor_name}${log.actor_role ? ` (${log.actor_role})` : ''}`
                    : 'System'}
                </span>
                <span>
                  {log.entity_type
                    ? `${log.entity_type}${log.entity_id ? ` #${log.entity_id}` : ''}`
                    : '-'}
                </span>
                <span>{log.action}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </section>
  );
}
