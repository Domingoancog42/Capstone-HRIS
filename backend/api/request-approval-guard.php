<?php

function normalizeEmailValue(string $value): string
{
    return strtolower(trim($value));
}

function fetchRequestApprovalUserEmail(PDO $conn, int $userId): string
{
    if ($userId <= 0) {
        return '';
    }

    $statement = $conn->prepare(
        "SELECT COALESCE(`email`, '') AS `email`
         FROM `users`
         WHERE `id` = :id
         LIMIT 1"
    );
    $statement->execute([
        'id' => $userId,
    ]);

    $user = $statement->fetch();

    if (!$user) {
        return '';
    }

    return normalizeEmailValue((string) ($user['email'] ?? ''));
}

function isUserTryingToReviewOwnRequest(PDO $conn, int $userId, ?string $requestEmployeeEmail): bool
{
    $reviewerEmail = fetchRequestApprovalUserEmail($conn, $userId);
    $employeeEmail = normalizeEmailValue((string) ($requestEmployeeEmail ?? ''));

    return $reviewerEmail !== '' && $employeeEmail !== '' && $reviewerEmail === $employeeEmail;
}
