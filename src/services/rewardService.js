import {
  attachToEmployeeRecord,
  buildPlaceholderMap,
  createDefaultCertificateDesign,
  generateCertificateFile,
} from './certificateService';
import { api } from './api';

const REWARD_STORAGE_KEY = 'hris_rewards_items';
const REWARD_DRAFT_STORAGE_KEY = 'hris_rewards_pending_draft';
const REWARD_TYPE_STORAGE_KEY = 'hris_reward_types_catalog';
const FALLBACK_COMPANY_NAME = 'Human Resource Information System';

const FALLBACK_EMPLOYEES = [
  {
    designation: 'Administrative Assistant II',
    division: 'Finance & Administrative Management',
    employee_id: 'EMP2026-01',
    email: 'ariana.delacruz@hris.local',
    full_name: 'Ariana Dela Cruz',
    id: 'sample-employee-1',
    profile_image: '',
    status: 'Active',
  },
  {
    designation: 'HR Staff',
    division: 'Office of the Regional Director',
    employee_id: 'EMP2026-02',
    email: 'marco.santos@hris.local',
    full_name: 'Marco Santos',
    id: 'sample-employee-2',
    profile_image: '',
    status: 'Active',
  },
  {
    designation: 'Chief Administrative Officer',
    division: 'Finance & Administrative Management',
    employee_id: 'EMP2026-03',
    email: 'lena.mercado@hris.local',
    full_name: 'Lena Mercado',
    id: 'sample-employee-3',
    profile_image: '',
    status: 'Active',
  },
];

const DEFAULT_REWARD_TYPES = [
  {
    color: 'Gold',
    created_at: '2026-01-05T08:00:00.000Z',
    credit_amount: 5000,
    credit_type: 'Bonus',
    description:
      'Recognizes employees for their long-term commitment and loyalty to the organization.',
    icon: 'Trophy',
    id: 'reward_type_loyalty_award',
    is_active: true,
    reward_name: 'Loyalty Award',
    updated_at: '2026-01-05T08:00:00.000Z',
  },
  {
    color: 'Blue',
    created_at: '2026-01-05T08:05:00.000Z',
    credit_amount: 1500,
    credit_type: 'Incentive',
    description: 'Honors employees who consistently support and uplift their teammates.',
    icon: 'Star',
    id: 'reward_type_team_player_award',
    is_active: true,
    reward_name: 'Team Player Award',
    updated_at: '2026-01-05T08:05:00.000Z',
  },
  {
    color: 'Emerald',
    created_at: '2026-01-05T08:10:00.000Z',
    credit_amount: 2500,
    credit_type: 'Performance',
    description: 'Recognizes outstanding achievement in performance metrics and delivery.',
    icon: 'Medal',
    id: 'reward_type_performance_excellence',
    is_active: true,
    reward_name: 'Performance Excellence',
    updated_at: '2026-01-05T08:10:00.000Z',
  },
  {
    color: 'Violet',
    created_at: '2026-01-05T08:15:00.000Z',
    credit_amount: 2000,
    credit_type: 'Bonus',
    description: 'Celebrates creative thinking, process improvements, and fresh ideas.',
    icon: 'Sparkles',
    id: 'reward_type_innovation_spark',
    is_active: true,
    reward_name: 'Innovation Spark',
    updated_at: '2026-01-05T08:15:00.000Z',
  },
  {
    color: 'Rose',
    created_at: '2026-01-05T08:20:00.000Z',
    credit_amount: 3000,
    credit_type: 'Recognition',
    description: 'Marks meaningful service milestones and sustained contribution over time.',
    icon: 'Award',
    id: 'reward_type_service_milestone',
    is_active: true,
    reward_name: 'Service Milestone',
    updated_at: '2026-01-05T08:20:00.000Z',
  },
];

function isBrowser() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readStorage(key, fallbackValue) {
  if (!isBrowser()) {
    return fallbackValue;
  }

  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? JSON.parse(rawValue) : fallbackValue;
  } catch (error) {
    return fallbackValue;
  }
}

function writeStorage(key, value) {
  if (!isBrowser()) {
    return value;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
  return value;
}

function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeAmount(value) {
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? parsedValue : 0;
}

function normalizeDivision(division = {}) {
  return {
    id: division.id || generateId('division'),
    is_archived: Number(division.is_archived) === 1,
    name: division.name || division.division || 'Unassigned Division',
  };
}

function normalizeEmployee(employee = {}) {
  return {
    designation:
      employee.designation ||
      employee.position ||
      employee.job_title ||
      'Team Member',
    division: employee.division || employee.department || 'General Services',
    employee_id: employee.employee_id || employee.employeeCode || '',
    email: employee.email || '',
    full_name:
      employee.full_name ||
      employee.employee_name ||
      employee.name ||
      'Unnamed Employee',
    id: employee.id || employee.employee_id || generateId('employee'),
    profile_image: employee.profile_image || employee.photo || '',
    status: employee.status || 'Active',
  };
}

function normalizeRewardComment(comment = {}) {
  return {
    author_id: comment.author_id || null,
    author_name: comment.author_name || comment.author || 'HR Team',
    author_role: comment.author_role || '',
    body: comment.body || comment.comment || comment.text || '',
    created_at: comment.created_at || new Date().toISOString(),
    id: comment.id || generateId('reward_comment'),
  };
}

export function createRewardActorKey(actor = {}) {
  const actorId = actor.id || actor.user_id || actor.employee_id || '';
  const actorName =
    actor.username || actor.full_name || actor.employee_name || actor.name || actor.email || '';
  const actorRole = actor.role || '';

  return [actorId, actorName, actorRole].filter(Boolean).join('::');
}

function normalizeLikedByEntries(likedBy = []) {
  return Array.from(
    new Set(
      (Array.isArray(likedBy) ? likedBy : [])
        .map((entry) => String(entry || '').trim())
        .filter(Boolean),
    ),
  );
}

function normalizeComparableValue(value) {
  return String(value || '').trim().toLowerCase();
}

function parseRewardDateValue(value) {
  if (!value) {
    return null;
  }

  const normalizedValue =
    /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? `${value}T00:00:00` : value;
  const parsedDate = new Date(normalizedValue);

  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

function createRewardTypeLookup(rewardTypes) {
  return rewardTypes.reduce((lookupMap, rewardType) => {
    const rewardTypeId = String(rewardType.id || '').trim();
    const rewardTypeName = normalizeComparableValue(rewardType.reward_name);

    if (rewardTypeId) {
      lookupMap.set(rewardTypeId, rewardType);
    }

    if (rewardTypeName && !lookupMap.has(rewardTypeName)) {
      lookupMap.set(rewardTypeName, rewardType);
    }

    return lookupMap;
  }, new Map());
}

function buildFeedEntry(reward) {
  const comments = Array.isArray(reward.comments)
    ? reward.comments
        .map(normalizeRewardComment)
        .sort((leftComment, rightComment) =>
          String(rightComment.created_at).localeCompare(String(leftComment.created_at)),
        )
    : [];
  const likedBy = normalizeLikedByEntries(reward.liked_by);

  return {
    ...reward,
    comment_count: Array.isArray(reward.comments)
      ? comments.length
      : Number(reward.comment_count || 0),
    comments,
    credit_amount: normalizeAmount(reward.credit_amount),
    credit_type: reward.credit_type || reward.category || 'Recognition',
    like_count: Array.isArray(reward.liked_by) ? likedBy.length : Number(reward.like_count || 0),
    liked_by: likedBy,
    status: reward.status || 'draft',
  };
}

function buildRewardTypeEntry(rewardType = {}) {
  const now = new Date().toISOString();

  return {
    color: rewardType.color || 'Gold',
    created_at: rewardType.created_at || now,
    credit_amount: normalizeAmount(rewardType.credit_amount),
    credit_type: rewardType.credit_type || 'Bonus',
    description: rewardType.description || '',
    icon: rewardType.icon || 'Trophy',
    id: rewardType.id || generateId('reward_type'),
    is_active:
      typeof rewardType.is_active === 'boolean' ? rewardType.is_active : true,
    reward_name: rewardType.reward_name || 'Recognition Award',
    updated_at: rewardType.updated_at || now,
  };
}

function getAllRewards() {
  return readStorage(REWARD_STORAGE_KEY, []).map(buildFeedEntry);
}

function saveRewards(rewards) {
  return writeStorage(REWARD_STORAGE_KEY, rewards.map(buildFeedEntry));
}

function getAllRewardTypes() {
  return readStorage(REWARD_TYPE_STORAGE_KEY, DEFAULT_REWARD_TYPES).map(buildRewardTypeEntry);
}

function saveRewardTypes(rewardTypes) {
  return writeStorage(REWARD_TYPE_STORAGE_KEY, rewardTypes.map(buildRewardTypeEntry));
}

export async function fetchEmployees() {
  try {
    const response = await api.get('/employees.php');
    const employees = Array.isArray(response.data?.employees)
      ? response.data.employees.map(normalizeEmployee)
      : [];

    if (employees.length > 0) {
      return employees.filter((employee) => employee.status === 'Active');
    }

    return FALLBACK_EMPLOYEES;
  } catch (error) {
    return FALLBACK_EMPLOYEES;
  }
}

export async function fetchDivisions() {
  try {
    const response = await api.get('/divisions.php');
    const divisions = Array.isArray(response.data?.divisions)
      ? response.data.divisions.map(normalizeDivision).filter((division) => !division.is_archived)
      : [];

    if (divisions.length > 0) {
      return divisions;
    }

    return Array.from(
      new Set(FALLBACK_EMPLOYEES.map((employee) => employee.division).filter(Boolean)),
    ).map((divisionName) => normalizeDivision({ name: divisionName }));
  } catch (error) {
    return Array.from(
      new Set(FALLBACK_EMPLOYEES.map((employee) => employee.division).filter(Boolean)),
    ).map((divisionName) => normalizeDivision({ name: divisionName }));
  }
}

export async function fetchRewardTypes() {
  return getAllRewardTypes();
}

export async function createRewardType(payload = {}) {
  const rewardTypes = getAllRewardTypes();
  const now = new Date().toISOString();
  const nextRewardType = buildRewardTypeEntry({
    ...payload,
    created_at: now,
    id: payload.id || generateId('reward_type'),
    updated_at: now,
  });

  saveRewardTypes([nextRewardType, ...rewardTypes]);
  return nextRewardType;
}

export async function updateRewardType(rewardTypeId, payload = {}) {
  const rewardTypes = getAllRewardTypes();
  let updatedRewardType = null;

  const nextRewardTypes = rewardTypes.map((rewardType) => {
    if (String(rewardType.id) !== String(rewardTypeId)) {
      return rewardType;
    }

    updatedRewardType = buildRewardTypeEntry({
      ...rewardType,
      ...payload,
      id: rewardType.id,
      updated_at: new Date().toISOString(),
    });

    return updatedRewardType;
  });

  saveRewardTypes(nextRewardTypes);
  return updatedRewardType;
}

export async function deleteRewardType(rewardTypeId) {
  const rewardTypes = getAllRewardTypes();
  const nextRewardTypes = rewardTypes.filter(
    (rewardType) => String(rewardType.id) !== String(rewardTypeId),
  );
  const deletedCount = rewardTypes.length - nextRewardTypes.length;

  saveRewardTypes(nextRewardTypes);
  return deletedCount > 0;
}

export async function createReward(payload = {}) {
  const rewards = getAllRewards();
  const now = new Date().toISOString();
  const employee = normalizeEmployee(payload.employee || {});
  const normalizedNotes = payload.notes || payload.description || '';
  const derivedRewardTitle =
    payload.reward_title ||
    payload.title ||
    payload.reward_type ||
    (employee.full_name ? `Recognition for ${employee.full_name}` : 'Recognition Submission');
  const nextReward = buildFeedEntry({
    award_date: payload.award_date || now.slice(0, 10),
    category: payload.category || 'Recognition',
    certificate_id: payload.certificate_id || null,
    certificate_preview_url: payload.certificate_preview_url || '',
    company_name: payload.company_name || FALLBACK_COMPANY_NAME,
    comments: Array.isArray(payload.comments)
      ? payload.comments.map(normalizeRewardComment)
      : [],
    credit_amount: normalizeAmount(payload.credit_amount),
    credit_type: payload.credit_type || payload.category || 'Recognition',
    created_at: now,
    description: normalizedNotes,
    employee,
    employee_id: payload.employee_id || employee.id,
    employee_name: payload.employee_name || employee.full_name,
    employee_photo: payload.employee_photo || employee.profile_image || '',
    id: payload.id || generateId('reward'),
    like_count: payload.like_count || 0,
    liked_by: normalizeLikedByEntries(payload.liked_by),
    notes: normalizedNotes,
    reward_title: derivedRewardTitle,
    reward_type: payload.reward_type || 'Recognition',
    reward_type_id: payload.reward_type_id || null,
    status: payload.status || 'draft',
    template_id: payload.template_id || null,
    updated_at: now,
  });

  saveRewards([nextReward, ...rewards]);
  return nextReward;
}

export async function updateReward(rewardId, payload = {}) {
  const rewards = getAllRewards();
  let updatedReward = null;
  const nextDescription =
    Object.prototype.hasOwnProperty.call(payload, 'description') ||
    Object.prototype.hasOwnProperty.call(payload, 'notes')
      ? payload.description ?? payload.notes ?? ''
      : undefined;
  const nextComments = Array.isArray(payload.comments)
    ? payload.comments.map(normalizeRewardComment)
    : undefined;
  const nextLikedBy = Array.isArray(payload.liked_by)
    ? normalizeLikedByEntries(payload.liked_by)
    : undefined;

  const nextRewards = rewards.map((reward) => {
    if (String(reward.id) !== String(rewardId)) {
      return reward;
    }

    updatedReward = buildFeedEntry({
      ...reward,
      ...payload,
      ...(nextDescription !== undefined
        ? {
            description: nextDescription,
            notes: nextDescription,
          }
        : {}),
      ...(nextComments !== undefined
        ? {
            comments: nextComments,
          }
        : {}),
      ...(nextLikedBy !== undefined
        ? {
            liked_by: nextLikedBy,
          }
        : {}),
      employee: payload.employee ? normalizeEmployee(payload.employee) : reward.employee,
      updated_at: new Date().toISOString(),
    });

    return updatedReward;
  });

  saveRewards(nextRewards);
  return updatedReward;
}

export async function publishRecognition(rewardId) {
  return updateReward(rewardId, {
    status: 'published',
  });
}

export async function likeReward(rewardId, actor = {}) {
  const reward = await fetchRewardById(rewardId);

  if (!reward) {
    throw new Error('The selected reward could not be found.');
  }

  const actorKey = createRewardActorKey(actor);

  if (!actorKey) {
    throw new Error('Unable to identify the current user for this like.');
  }

  const currentLikedBy = normalizeLikedByEntries(reward.liked_by);

  if (currentLikedBy.includes(actorKey)) {
    return updateReward(rewardId, {
      liked_by: currentLikedBy.filter((entry) => entry !== actorKey),
    });
  }

  return updateReward(rewardId, {
    liked_by: [...currentLikedBy, actorKey],
  });
}

export async function addRewardComment(rewardId, payload = {}) {
  const reward = await fetchRewardById(rewardId);

  if (!reward) {
    throw new Error('The selected reward could not be found.');
  }

  const commentBody = String(payload.body || payload.comment || '').trim();

  if (!commentBody) {
    throw new Error('Please enter a comment before posting.');
  }

  const nextComment = normalizeRewardComment({
    ...payload,
    body: commentBody,
  });
  const nextComments = [nextComment, ...(Array.isArray(reward.comments) ? reward.comments : [])];

  return updateReward(rewardId, {
    comments: nextComments,
  });
}

export async function fetchRewardCreditsLedger() {
  const periodFormatter = new Intl.DateTimeFormat('en-PH', {
    month: 'long',
    year: 'numeric',
  });
  const rewardTypeLookup = createRewardTypeLookup(getAllRewardTypes());

  return getAllRewards()
    .filter((reward) => reward.status === 'published')
    .map((reward) => {
      const matchedRewardType =
        rewardTypeLookup.get(String(reward.reward_type_id || '').trim()) ||
        rewardTypeLookup.get(normalizeComparableValue(reward.reward_type)) ||
        rewardTypeLookup.get(normalizeComparableValue(reward.reward_title)) ||
        null;
      const creditAmount =
        normalizeAmount(reward.credit_amount) || normalizeAmount(matchedRewardType?.credit_amount);
      const creditType =
        reward.credit_type ||
        reward.category ||
        matchedRewardType?.credit_type ||
        'Recognition';
      const rewardDate =
        parseRewardDateValue(reward.award_date) || parseRewardDateValue(reward.created_at);
      const periodKey = rewardDate
        ? `${rewardDate.getFullYear()}-${String(rewardDate.getMonth() + 1).padStart(2, '0')}`
        : '';

      return {
        award_date: reward.award_date || '',
        created_at: reward.created_at || '',
        credit_amount: creditAmount,
        credit_type: creditType,
        employee_division:
          reward.employee?.division || reward.employee?.department || 'Unassigned Division',
        employee_id: reward.employee_id || reward.employee?.id || '',
        employee_name: reward.employee_name || reward.employee?.full_name || 'Employee',
        id: reward.id,
        period_key: periodKey,
        period_label: rewardDate ? periodFormatter.format(rewardDate) : 'No period',
        reward_name:
          reward.reward_title ||
          reward.reward_type ||
          matchedRewardType?.reward_name ||
          'Recognition Award',
      };
    })
    .sort((leftEntry, rightEntry) => {
      const leftDate = parseRewardDateValue(leftEntry.created_at) || parseRewardDateValue(leftEntry.award_date);
      const rightDate =
        parseRewardDateValue(rightEntry.created_at) || parseRewardDateValue(rightEntry.award_date);

      return (rightDate?.getTime() || 0) - (leftDate?.getTime() || 0);
    });
}

export async function fetchRecognitionFeed() {
  return getAllRewards()
    .filter((reward) => reward.status === 'published')
    .sort((leftReward, rightReward) =>
      String(rightReward.award_date || rightReward.created_at).localeCompare(
        String(leftReward.award_date || leftReward.created_at),
      ),
    );
}

export async function fetchRewardById(rewardId) {
  return getAllRewards().find((reward) => String(reward.id) === String(rewardId)) || null;
}

export async function fetchRewardSummary() {
  const rewards = getAllRewards();
  const publishedRewards = rewards.filter((reward) => reward.status === 'published');
  const topEmployeeMap = publishedRewards.reduce((map, reward) => {
    const employeeKey = String(reward.employee_id || reward.employee?.id || reward.employee_name);

    if (!map.has(employeeKey)) {
      map.set(employeeKey, {
        count: 0,
        employeeName: reward.employee_name || reward.employee?.full_name || 'Employee',
      });
    }

    map.get(employeeKey).count += 1;
    return map;
  }, new Map());
  const topRecognizedEmployees = Array.from(topEmployeeMap.values())
    .sort((leftEntry, rightEntry) => rightEntry.count - leftEntry.count)
    .slice(0, 3);
  const currentMonthKey = new Date().toISOString().slice(0, 7);

  return {
    monthlyRecognitionCount: publishedRewards.filter((reward) =>
      String(reward.award_date || reward.created_at).startsWith(currentMonthKey),
    ).length,
    topRecognizedEmployees,
    totalCertificatesGenerated: rewards.filter((reward) => reward.certificate_id).length,
    totalRewards: rewards.length,
  };
}

export async function saveRewardDraft(draft = {}) {
  writeStorage(REWARD_DRAFT_STORAGE_KEY, {
    ...draft,
    saved_at: new Date().toISOString(),
  });

  return draft;
}

export async function getRewardDraft() {
  return readStorage(REWARD_DRAFT_STORAGE_KEY, null);
}

export async function clearRewardDraft() {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(REWARD_DRAFT_STORAGE_KEY);
}

export async function attachCertificateToReward({
  companyName = FALLBACK_COMPANY_NAME,
  employee,
  reward,
  templateDesign = createDefaultCertificateDesign(),
  templateId = null,
}) {
  const generatedCertificate = await generateCertificateFile({
    companyName,
    employee,
    reward,
    templateDesign,
  });
  const certificateRecord = await attachToEmployeeRecord({
    employeeId: employee?.id || reward?.employee_id,
    generatedFilePath: generatedCertificate.svgDataUrl,
    metadata: {
      award_date: reward?.award_date,
      template_snapshot: templateDesign,
      variables: buildPlaceholderMap({
        companyName,
        employee,
        reward,
      }),
    },
    rewardId: reward?.id || null,
    templateId,
  });
  let nextReward = reward;

  if (!reward?.id) {
    nextReward = await createReward({
      ...reward,
      company_name: companyName,
      employee,
    });
  }

  const updatedReward = await updateReward(nextReward.id, {
    certificate_id: certificateRecord.id,
    certificate_preview_url: generatedCertificate.svgDataUrl,
    status: 'published',
    template_id: templateId,
  });

  return {
    certificateRecord,
    generatedCertificate,
    reward: updatedReward,
  };
}

const rewardService = {
  attachCertificateToReward,
  clearRewardDraft,
  createReward,
  createRewardType,
  deleteRewardType,
  fetchDivisions,
  fetchEmployees,
  fetchRewardCreditsLedger,
  fetchRecognitionFeed,
  fetchRewardById,
  fetchRewardSummary,
  fetchRewardTypes,
  getRewardDraft,
  likeReward,
  publishRecognition,
  saveRewardDraft,
  addRewardComment,
  updateReward,
  updateRewardType,
};

export default rewardService;
