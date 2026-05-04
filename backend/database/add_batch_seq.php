<?php
require __DIR__ . '/../api/connection-pdo.php';

try {
    $cols = $conn->query("SHOW COLUMNS FROM `payroll` LIKE 'batch_seq'")->fetchAll();
    if (empty($cols)) {
        $conn->exec("ALTER TABLE `payroll` ADD COLUMN `batch_seq` INT UNSIGNED NULL DEFAULT NULL AFTER `batch_id`");
        echo "Added batch_seq column.\n";
    } else {
        echo "batch_seq column already exists.\n";
    }

    // Assign sequential batch_seq to existing batches ordered by created_at
    $batches = $conn->query(
        "SELECT DISTINCT `batch_id`, MIN(`created_at`) AS `first_created`
         FROM `payroll`
         WHERE `batch_id` IS NOT NULL
         GROUP BY `batch_id`
         ORDER BY MIN(`created_at`) ASC"
    )->fetchAll();

    $seq = 1;
    $stmt = $conn->prepare("UPDATE `payroll` SET `batch_seq` = :seq WHERE `batch_id` = :batch_id");
    foreach ($batches as $batch) {
        $stmt->execute(['seq' => $seq, 'batch_id' => $batch['batch_id']]);
        $seq++;
    }

    echo "Assigned batch_seq to " . count($batches) . " batches.\n";
    echo "Done.\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
