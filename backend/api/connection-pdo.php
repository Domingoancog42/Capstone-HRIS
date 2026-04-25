<?php
require_once __DIR__ . '/env-loader.php';

$servername = env('DB_HOST', 'localhost');
$dbusername = env('DB_USERNAME', 'root');
$dbpassword = env('DB_PASSWORD', '');
$dbname = env('DB_NAME', 'hris');

try {
    $conn = new PDO(
        "mysql:host=$servername;dbname=$dbname;charset=utf8mb4",
        $dbusername,
        $dbpassword,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
} catch (PDOException $e) {
    // Log the full error server-side, never expose details to the client
    error_log('Database connection failed: ' . $e->getMessage());
    throw new PDOException('Database connection failed.', (int) $e->getCode());
}
?>
