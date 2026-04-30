<?php

function normalizeLeaveTypeKey(string $value): string
{
    $normalizedValue = strtolower(trim($value));
    $normalizedValue = str_replace(['(', ')'], ' ', $normalizedValue);
    $normalizedValue = preg_replace('/\bleave\b/i', ' ', $normalizedValue);
    $normalizedValue = preg_replace('/[^a-z0-9]+/i', ' ', $normalizedValue);
    $normalizedValue = preg_replace('/\s+/', ' ', $normalizedValue);

    return trim((string) $normalizedValue);
}

function getOfficialLeaveTypeDefinitions(): array
{
    return [
        [
            'description' => 'Leave for rest, recreation, or personal reasons.',
            'max_days' => null,
            'name' => 'Vacation Leave',
            'policy_note' => 'Deduct from the employee vacation leave balance after final approval.',
            'sort_order' => 1,
            'uses_balance' => true,
        ],
        [
            'description' => 'Leave required by policy and charged against the employee leave credits.',
            'max_days' => null,
            'name' => 'Mandatory/Forced Leave',
            'policy_note' => 'Deduct from the employee mandatory/forced leave balance after final approval.',
            'sort_order' => 2,
            'uses_balance' => true,
        ],
        [
            'description' => 'Leave for illness, injury, or medical treatment of the employee.',
            'max_days' => null,
            'name' => 'Sick Leave',
            'policy_note' => 'Deduct from the employee sick leave balance after final approval.',
            'sort_order' => 3,
            'uses_balance' => true,
        ],
        [
            'description' => 'Leave granted to a female employee for childbirth and recovery.',
            'max_days' => null,
            'name' => 'Maternity Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 4,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave granted to a male employee to support his spouse during childbirth.',
            'max_days' => null,
            'name' => 'Paternity Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 5,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave for personal matters or important family events.',
            'max_days' => null,
            'name' => 'Special Privilege Leave',
            'policy_note' => 'Deduct from the employee special privilege leave balance after final approval.',
            'sort_order' => 6,
            'uses_balance' => true,
        ],
        [
            'description' => 'Leave granted to employees who are certified solo parents.',
            'max_days' => null,
            'name' => 'Solo Parent Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 7,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave granted for examination or completion of studies.',
            'max_days' => null,
            'name' => 'Study Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 8,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave granted to victims of violence against women and their children.',
            'max_days' => 10,
            'name' => '10-Day VAWC Leave',
            'policy_note' => 'Policy-based special leave with a maximum of 10 days per request.',
            'sort_order' => 9,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave for medical rehabilitation or therapy.',
            'max_days' => null,
            'name' => 'Rehabilitation Privilege Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 10,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave granted to women who undergo surgery due to gynecological disorders.',
            'max_days' => null,
            'name' => 'Special Leave Benefits for Women',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 11,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave granted during natural disasters or calamities.',
            'max_days' => null,
            'name' => 'Special Emergency (Calamity) Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 12,
            'uses_balance' => false,
        ],
        [
            'description' => 'Leave granted to employees who are legally adopting a child.',
            'max_days' => null,
            'name' => 'Adoption Leave',
            'policy_note' => 'Policy-based special leave. This does not deduct from regular leave balances.',
            'sort_order' => 13,
            'uses_balance' => false,
        ],
        [
            'description' => 'Other leave type subject to internal policy review.',
            'max_days' => null,
            'name' => 'Others',
            'policy_note' => 'Deduct from the employee Others leave balance after final approval.',
            'sort_order' => 14,
            'uses_balance' => true,
        ],
    ];
}

function getOfficialLeaveTypeDefinitionMap(): array
{
    static $definitionMap = null;

    if ($definitionMap !== null) {
        return $definitionMap;
    }

    $definitionMap = [];

    foreach (getOfficialLeaveTypeDefinitions() as $definition) {
        $definitionMap[$definition['name']] = $definition;
    }

    return $definitionMap;
}

function getLegacyLeaveTypeAliasMap(): array
{
    return [
        '10 day vawc' => '10-Day VAWC Leave',
        'adoption' => 'Adoption Leave',
        'mandatory forced' => 'Mandatory/Forced Leave',
        'maternity' => 'Maternity Leave',
        'other' => 'Others',
        'others' => 'Others',
        'paternity' => 'Paternity Leave',
        'rehabilitation privilege' => 'Rehabilitation Privilege Leave',
        'sick' => 'Sick Leave',
        'solo parent' => 'Solo Parent Leave',
        'special' => 'Special Privilege Leave',
        'special emergency calamity' => 'Special Emergency (Calamity) Leave',
        'special privilege' => 'Special Privilege Leave',
        'study' => 'Study Leave',
        'vacation' => 'Vacation Leave',
    ];
}

function resolveOfficialLeaveTypeName(string $value): ?string
{
    $normalizedValue = normalizeLeaveTypeKey($value);

    if ($normalizedValue === '') {
        return null;
    }

    $definitionMap = getOfficialLeaveTypeDefinitionMap();

    foreach (array_keys($definitionMap) as $officialName) {
        if (normalizeLeaveTypeKey($officialName) === $normalizedValue) {
            return $officialName;
        }
    }

    $legacyAliasMap = getLegacyLeaveTypeAliasMap();

    return $legacyAliasMap[$normalizedValue] ?? null;
}

function getLeaveTypeDefinition(string $value): ?array
{
    $officialName = resolveOfficialLeaveTypeName($value);

    if ($officialName === null) {
        return null;
    }

    $definitionMap = getOfficialLeaveTypeDefinitionMap();

    return $definitionMap[$officialName] ?? null;
}

function getDeductibleLeaveTypes(): array
{
    $deductibleTypes = [];

    foreach (getOfficialLeaveTypeDefinitions() as $definition) {
        if (!empty($definition['uses_balance'])) {
            $deductibleTypes[] = $definition['name'];
        }
    }

    return $deductibleTypes;
}

function isBalanceDeductibleLeaveType(string $value): bool
{
    $definition = getLeaveTypeDefinition($value);

    return $definition !== null && !empty($definition['uses_balance']);
}
