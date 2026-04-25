<?php

require_once __DIR__ . '/app-settings-store.php';

const REQUEST_LIMIT_SETTINGS = [
    'leave_request_limit'       => ['table' => 'leave_request', 'default' => 0],
    'travel_order_limit'        => ['table' => 'travel_orders', 'default' => 0],
    'compensatory_limit'        => ['table' => 'compensatory',  'default' => 0],
    'pass_slip_limit'           => ['table' => 'pass_slips',    'default' => 0],
];

/**
 * Count all rows in a request table (total requests system-wide).
 */
function countTotalRequests(PDO $conn, string $tableName): int
{
    $statement = $conn->query(
        'SELECT COUNT(*) FROM `' . $tableName . '`'
    );

    return (int) $statement->fetchColumn();
}

/**
 * Enforce the request limit for a given request type.
 * Returns silently if within limits or if the limit is disabled (0).
 * Calls respond() and exits if the limit is exceeded.
 *
 * @param PDO    $conn          Database connection
 * @param string $settingKey    The settings key (e.g. 'leave_request_limit')
 * @param string $requestLabel  Human-readable label for errors (e.g. 'leave request')
 */
function enforceRequestLimit(PDO $conn, string $settingKey, string $requestLabel): void
{
    if (!isset(REQUEST_LIMIT_SETTINGS[$settingKey])) {
        return;
    }

    $config = REQUEST_LIMIT_SETTINGS[$settingKey];
    $defaultValue = (string) $config['default'];
    $limitValue = (int) fetchAppSettingValue($conn, $settingKey, $defaultValue);

    // 0 means unlimited / disabled
    if ($limitValue <= 0) {
        return;
    }

    $currentCount = countTotalRequests($conn, $config['table']);

    if ($currentCount >= $limitValue) {
        http_response_code(403);
        echo json_encode([
            'message' => sprintf(
                'The system limit of %d %s%s has been reached. No new requests can be submitted until the limit is increased by an administrator.',
                $limitValue,
                $requestLabel,
                $limitValue === 1 ? '' : 's'
            ),
        ]);
        exit;
    }
}
