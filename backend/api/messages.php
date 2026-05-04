<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/cors.php';
applyCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require __DIR__ . '/connection-pdo.php';
require_once __DIR__ . '/session-guard.php';

function respond(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function parseJsonPayload(): array
{
    $payload = json_decode(file_get_contents('php://input'), true);
    return is_array($payload) ? $payload : [];
}

function getMessageTextLength(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function messagesColumnExists(PDO $conn, string $columnName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`COLUMNS`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = \'messages\'
           AND `COLUMN_NAME` = :column_name
         LIMIT 1'
    );
    $statement->execute(['column_name' => $columnName]);

    return (bool) $statement->fetchColumn();
}

function messagesIndexExists(PDO $conn, string $indexName): bool
{
    $statement = $conn->prepare(
        'SELECT 1
         FROM `INFORMATION_SCHEMA`.`STATISTICS`
         WHERE `TABLE_SCHEMA` = DATABASE()
           AND `TABLE_NAME` = \'messages\'
           AND `INDEX_NAME` = :index_name
         LIMIT 1'
    );
    $statement->execute(['index_name' => $indexName]);

    return (bool) $statement->fetchColumn();
}

function ensureMessagesTable(PDO $conn): void
{
    $conn->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS `messages` (
  `Message_ID` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sender_id` INT UNSIGNED NOT NULL,
  `receiver_id` INT UNSIGNED NOT NULL,
  `message_text` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Message_ID`),
  KEY `idx_messages_sender_receiver_created` (`sender_id`, `receiver_id`, `created_at`),
  KEY `idx_messages_receiver_read` (`receiver_id`, `is_read`),
  KEY `idx_messages_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL
    );

    if (!messagesColumnExists($conn, 'Message_ID')) {
        $conn->exec('ALTER TABLE `messages` ADD COLUMN `Message_ID` INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST');
    } else {
        $primaryExists = messagesIndexExists($conn, 'PRIMARY');
        $messageIdExtraStatement = $conn->query("SHOW COLUMNS FROM `messages` LIKE 'Message_ID'");
        $messageIdColumn = $messageIdExtraStatement->fetch() ?: [];
        $hasAutoIncrement = str_contains(strtolower((string) ($messageIdColumn['Extra'] ?? '')), 'auto_increment');

        if (!$primaryExists) {
            $conn->exec('ALTER TABLE `messages` MODIFY COLUMN `Message_ID` INT UNSIGNED NOT NULL AUTO_INCREMENT, ADD PRIMARY KEY (`Message_ID`)');
        } elseif (!$hasAutoIncrement) {
            $conn->exec('ALTER TABLE `messages` MODIFY COLUMN `Message_ID` INT UNSIGNED NOT NULL AUTO_INCREMENT');
        }
    }

    $columns = [
        'sender_id' => 'INT UNSIGNED NOT NULL',
        'receiver_id' => 'INT UNSIGNED NOT NULL',
        'message_text' => 'TEXT NOT NULL',
        'is_read' => 'TINYINT(1) NOT NULL DEFAULT 0',
        'created_at' => 'TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP',
    ];

    foreach ($columns as $columnName => $definition) {
        if (!messagesColumnExists($conn, $columnName)) {
            $conn->exec(sprintf('ALTER TABLE `messages` ADD COLUMN `%s` %s', $columnName, $definition));
        }
    }

    $indexes = [
        'idx_messages_sender_receiver_created' => '(`sender_id`, `receiver_id`, `created_at`)',
        'idx_messages_receiver_read' => '(`receiver_id`, `is_read`)',
        'idx_messages_created' => '(`created_at`)',
    ];

    foreach ($indexes as $indexName => $definition) {
        if (!messagesIndexExists($conn, $indexName)) {
            $conn->exec(sprintf('ALTER TABLE `messages` ADD INDEX `%s` %s', $indexName, $definition));
        }
    }
}

function usersArchiveColumnExists(PDO $conn): bool
{
    $statement = $conn->query("SHOW COLUMNS FROM `users` LIKE 'is_archived'");
    return (bool) $statement->fetch();
}

function fetchMessageUsers(PDO $conn, int $currentUserId): array
{
    $archiveFilter = usersArchiveColumnExists($conn) ? 'AND COALESCE(`users`.`is_archived`, 0) = 0' : '';
    $statement = $conn->prepare(
        "SELECT
            `users`.`id`,
            COALESCE(NULLIF(`users`.`username`, ''), `users`.`email`, 'User') AS `name`,
            COALESCE(`users`.`email`, '') AS `email`,
            COALESCE(`roles`.`name`, '') AS `role`,
            COALESCE(`status_lookup`.`name`, '') AS `status`
         FROM `users`
         LEFT JOIN `roles` ON `roles`.`id` = `users`.`role_id`
         LEFT JOIN `status` AS `status_lookup` ON `status_lookup`.`id` = `users`.`status_id`
         WHERE `users`.`id` <> :current_user_id
           AND LOWER(COALESCE(`status_lookup`.`name`, 'Active')) = 'active'
           {$archiveFilter}
         ORDER BY `role` ASC, `name` ASC"
    );
    $statement->execute(['current_user_id' => $currentUserId]);

    return array_map(static function (array $user): array {
        return [
            'email' => trim((string) ($user['email'] ?? '')),
            'id' => (int) ($user['id'] ?? 0),
            'name' => trim((string) ($user['name'] ?? 'User')),
            'role' => trim((string) ($user['role'] ?? '')),
        ];
    }, $statement->fetchAll());
}

function fetchMessageUser(PDO $conn, int $userId): ?array
{
    $users = fetchMessageUsers($conn, 0);

    foreach ($users as $user) {
        if ((int) $user['id'] === $userId) {
            return $user;
        }
    }

    return null;
}

function formatMessageRow(array $row, int $currentUserId): array
{
    return [
        'created_at' => $row['created_at'] ?? null,
        'id' => (int) ($row['Message_ID'] ?? 0),
        'is_mine' => (int) ($row['sender_id'] ?? 0) === $currentUserId,
        'is_read' => (int) ($row['is_read'] ?? 0) === 1,
        'message_text' => (string) ($row['message_text'] ?? ''),
        'receiver_id' => (int) ($row['receiver_id'] ?? 0),
        'sender_id' => (int) ($row['sender_id'] ?? 0),
    ];
}

function fetchMessagesForConversation(PDO $conn, int $currentUserId, int $otherUserId): array
{
    $markReadStatement = $conn->prepare(
        'UPDATE `messages`
         SET `is_read` = 1
         WHERE `sender_id` = :other_user_id
           AND `receiver_id` = :current_user_id
           AND `is_read` = 0'
    );
    $markReadStatement->execute([
        'current_user_id' => $currentUserId,
        'other_user_id' => $otherUserId,
    ]);

    $statement = $conn->prepare(
        'SELECT *
         FROM `messages`
         WHERE (`sender_id` = :current_user_id_as_sender AND `receiver_id` = :other_user_id_as_receiver)
            OR (`sender_id` = :other_user_id_as_sender AND `receiver_id` = :current_user_id_as_receiver)
         ORDER BY `created_at` ASC, `Message_ID` ASC'
    );
    $statement->execute([
        'current_user_id_as_receiver' => $currentUserId,
        'current_user_id_as_sender' => $currentUserId,
        'other_user_id_as_receiver' => $otherUserId,
        'other_user_id_as_sender' => $otherUserId,
    ]);

    return array_map(
        static fn(array $row): array => formatMessageRow($row, $currentUserId),
        $statement->fetchAll()
    );
}

function fetchConversations(PDO $conn, int $currentUserId, array $users): array
{
    $usersById = [];

    foreach ($users as $user) {
        $usersById[(int) $user['id']] = $user;
    }

    $statement = $conn->prepare(
        'SELECT *
         FROM `messages`
         WHERE `sender_id` = :current_user_id_as_sender
            OR `receiver_id` = :current_user_id_as_receiver
         ORDER BY `created_at` DESC, `Message_ID` DESC'
    );
    $statement->execute([
        'current_user_id_as_receiver' => $currentUserId,
        'current_user_id_as_sender' => $currentUserId,
    ]);

    $conversations = [];

    foreach ($statement->fetchAll() as $row) {
        $rowSenderId = (int) ($row['sender_id'] ?? 0);
        $rowReceiverId = (int) ($row['receiver_id'] ?? 0);
        $otherUserId = $rowSenderId === $currentUserId ? $rowReceiverId : $rowSenderId;

        if ($otherUserId < 1 || !isset($usersById[$otherUserId])) {
            continue;
        }

        if (!isset($conversations[$otherUserId])) {
            $conversations[$otherUserId] = [
                'latest_message' => formatMessageRow($row, $currentUserId),
                'unread_count' => 0,
                'user' => $usersById[$otherUserId],
            ];
        }

        if ($rowReceiverId === $currentUserId && (int) ($row['is_read'] ?? 0) === 0) {
            $conversations[$otherUserId]['unread_count'] += 1;
        }
    }

    return array_values($conversations);
}

try {
    ensureMessagesTable($conn);

    $sessionUser = getSessionUser();
    $currentUserId = (int) ($sessionUser['id'] ?? 0);

    if ($currentUserId < 1) {
        respond(401, ['message' => 'Please sign in to use messages.']);
    }

    switch ($_SERVER['REQUEST_METHOD']) {
        case 'GET':
            $users = fetchMessageUsers($conn, $currentUserId);
            $selectedUserId = filter_var($_GET['with_user_id'] ?? null, FILTER_VALIDATE_INT);
            $selectedUserId = $selectedUserId === false ? null : $selectedUserId;
            $messages = [];
            $selectedUser = null;

            if ($selectedUserId !== null) {
                $selectedUser = fetchMessageUser($conn, $selectedUserId);

                if ($selectedUser === null || $selectedUserId === $currentUserId) {
                    respond(404, ['message' => 'The selected conversation user was not found.']);
                }

                $messages = fetchMessagesForConversation($conn, $currentUserId, $selectedUserId);
                $users = fetchMessageUsers($conn, $currentUserId);
            }

            respond(200, [
                'conversations' => fetchConversations($conn, $currentUserId, $users),
                'current_user_id' => $currentUserId,
                'messages' => $messages,
                'selected_user' => $selectedUser,
                'users' => $users,
            ]);
            break;

        case 'POST':
            $payload = parseJsonPayload();
            $receiverId = filter_var($payload['receiver_id'] ?? null, FILTER_VALIDATE_INT);
            $messageText = trim((string) ($payload['message_text'] ?? ''));

            if ($receiverId === false || $receiverId === null || $receiverId < 1 || $receiverId === $currentUserId) {
                respond(422, ['message' => 'Please select a valid recipient.']);
            }

            if ($messageText === '') {
                respond(422, ['message' => 'Please enter a message.']);
            }

            if (getMessageTextLength($messageText) > 5000) {
                respond(422, ['message' => 'Messages must not exceed 5,000 characters.']);
            }

            if (fetchMessageUser($conn, (int) $receiverId) === null) {
                respond(404, ['message' => 'The selected recipient was not found.']);
            }

            $statement = $conn->prepare(
                'INSERT INTO `messages` (`sender_id`, `receiver_id`, `message_text`, `is_read`)
                 VALUES (:sender_id, :receiver_id, :message_text, 0)'
            );
            $statement->execute([
                'message_text' => $messageText,
                'receiver_id' => (int) $receiverId,
                'sender_id' => $currentUserId,
            ]);

            $messageId = (int) $conn->lastInsertId();
            $messageStatement = $conn->prepare('SELECT * FROM `messages` WHERE `Message_ID` = :message_id LIMIT 1');
            $messageStatement->execute(['message_id' => $messageId]);

            respond(201, [
                'message' => 'Message sent.',
                'record' => formatMessageRow($messageStatement->fetch() ?: [], $currentUserId),
            ]);
            break;

        default:
            respond(405, ['message' => 'Method not allowed.']);
    }
} catch (Throwable $exception) {
    error_log('Messages API error: ' . $exception->getMessage());
    respond(500, ['message' => 'Unable to process messages right now.']);
}
