import { getStoredSystemSettings } from './systemSettings';

export const PASSWORD_CATEGORY_RULES = [
  {
    key: 'lowercase',
    label: 'Lower case letters (a-z)',
    test: (password) => /[a-z]/.test(password),
  },
  {
    key: 'uppercase',
    label: 'Upper case letters (A-Z)',
    test: (password) => /[A-Z]/.test(password),
  },
  {
    key: 'numbers',
    label: 'Numbers (0-9)',
    test: (password) => /\d/.test(password),
  },
  {
    key: 'special',
    label: 'Special characters (e.g. !@#$%^&*)',
    test: (password) => /[^A-Za-z0-9]/.test(password),
  },
];

export function getPasswordPolicyConfig() {
  const settings = getStoredSystemSettings();

  return {
    maximumLength: settings.password_max_length,
    minimumCategoryCount: settings.password_min_category_count,
    minimumLength: settings.password_min_length,
  };
}

export function getPasswordPolicyStatus(password = '', policyConfig = getPasswordPolicyConfig()) {
  const categoryChecks = PASSWORD_CATEGORY_RULES.map((rule) => ({
    ...rule,
    passed: rule.test(password),
  }));
  const passedCategoryCount = categoryChecks.filter((rule) => rule.passed).length;

  return {
    categoryChecks,
    categoryCountPassed: passedCategoryCount >= policyConfig.minimumCategoryCount,
    maximumLength: policyConfig.maximumLength,
    maximumLengthPassed: password.length <= policyConfig.maximumLength,
    minimumLengthPassed: password.length >= policyConfig.minimumLength,
    minimumCategoryCount: policyConfig.minimumCategoryCount,
    minimumLength: policyConfig.minimumLength,
    passedCategoryCount,
  };
}

export function isPasswordPolicySatisfied(
  password = '',
  policyConfig = getPasswordPolicyConfig(),
) {
  const policy = getPasswordPolicyStatus(password, policyConfig);

  return (
    policy.minimumLengthPassed &&
    policy.maximumLengthPassed &&
    policy.categoryCountPassed
  );
}
