import {
  attachToEmployeeRecord,
  buildPlaceholderMap,
  createDefaultCertificateDesign,
  generateCertificateFile,
} from './certificateService';
import { api } from './api';

const REWARD_STORAGE_KEY = 'hris_rewards_items';
const REWARD_DRAFT_STORAGE_KEY = 'hris_rewards_pending_draft';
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

function buildFeedEntry(reward) {
  return {
    ...reward,
    comment_count: Number(reward.comment_count || 0),
    like_count: Number(reward.like_count || 0),
    status: reward.status || 'draft',
  };
}

function getAllRewards() {
  return readStorage(REWARD_STORAGE_KEY, []).map(buildFeedEntry);
}

function saveRewards(rewards) {
  return writeStorage(REWARD_STORAGE_KEY, rewards.map(buildFeedEntry));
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

export async function createReward(payload = {}) {
  const rewards = getAllRewards();
  const now = new Date().toISOString();
  const employee = normalizeEmployee(payload.employee || {});
  const nextReward = buildFeedEntry({
    award_date: payload.award_date || now.slice(0, 10),
    category: payload.category || 'Recognition',
    certificate_id: payload.certificate_id || null,
    certificate_preview_url: payload.certificate_preview_url || '',
    company_name: payload.company_name || FALLBACK_COMPANY_NAME,
    created_at: now,
    description: payload.description || '',
    employee,
    employee_id: payload.employee_id || employee.id,
    employee_name: payload.employee_name || employee.full_name,
    employee_photo: payload.employee_photo || employee.profile_image || '',
    id: payload.id || generateId('reward'),
    like_count: payload.like_count || 0,
    reward_title: payload.reward_title || payload.title || 'Recognition Award',
    reward_type: payload.reward_type || 'Certificate',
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

  const nextRewards = rewards.map((reward) => {
    if (String(reward.id) !== String(rewardId)) {
      return reward;
    }

    updatedReward = buildFeedEntry({
      ...reward,
      ...payload,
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
  fetchEmployees,
  fetchRecognitionFeed,
  fetchRewardById,
  fetchRewardSummary,
  getRewardDraft,
  publishRecognition,
  saveRewardDraft,
  updateReward,
};

export default rewardService;
