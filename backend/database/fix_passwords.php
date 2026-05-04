<?php
$pdo = new PDO("mysql:host=127.0.0.1;dbname=hris;charset=utf8mb4", "root", "", [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

$hash = password_hash('123', PASSWORD_BCRYPT);

// verify it works
if (!password_verify('123', $hash)) {
    echo "ERROR: hash verification failed!\n";
    exit(1);
}

echo "Generated hash: $hash\n";
echo "Verified: password_verify('123', hash) = TRUE\n";

$stmt = $pdo->prepare("UPDATE users SET password_hash = ? WHERE id >= 12");
$stmt->execute([$hash]);
$count = $stmt->rowCount();

echo "Updated $count user passwords to '123'.\n";
echo "Done!\n";
