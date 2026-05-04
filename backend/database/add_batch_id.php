<?php
require __DIR__ . '/../api/connection-pdo.php';

try {
    // Check if batch_id column already exists
    $columns = $conn->query("SHOW COLUMNS FROM `payroll` LIKE 'batch_id'")->fetchAll();
    
    if (empty($columns)) {
        $conn->exec("ALTER TABLE `payroll` ADD COLUMN `batch_id` VARCHAR(36) NULL DEFAULT NULL AFTER `payroll_id`");
        $conn->exec("CREATE INDEX `idx_payroll_batch_id` ON `payroll` (`batch_id`)");
        echo "Added batch_id column and index.\n";
    } else {
        echo "batch_id column already exists.\n";
    }

    // Group existing payroll records by period_start, period_end and approximate created_at
    // Assign same batch_id to records that share the same period and were created within 5 seconds of each other
    $rows = $conn->query(
        "SELECT `payroll_id`, `period_start`, `period_end`, `created_at`, `batch_id`
         FROM `payroll`
         ORDER BY `created_at` ASC, `payroll_id` ASC"
    )->fetchAll();

    if (!empty($rows)) {
        $updateStmt = $conn->prepare("UPDATE `payroll` SET `batch_id` = :batch_id WHERE `payroll_id` = :payroll_id");
        $batches = [];
        
        foreach ($rows as $row) {
            if (!empty($row['batch_id'])) {
                continue; // Already assigned
            }
            
            $key = $row['period_start'] . '|' . $row['period_end'];
            $createdAt = strtotime($row['created_at']);
            
            $assignedBatch = null;
            if (isset($batches[$key])) {
                foreach ($batches[$key] as $batchInfo) {
                    if (abs($createdAt - $batchInfo['time']) <= 5) {
                        $assignedBatch = $batchInfo['id'];
                        break;
                    }
                }
            }
            
            if ($assignedBatch === null) {
                $assignedBatch = bin2hex(random_bytes(16));
                $batches[$key][] = ['id' => $assignedBatch, 'time' => $createdAt];
            }
            
            $updateStmt->execute([
                'batch_id' => $assignedBatch,
                'payroll_id' => $row['payroll_id'],
            ]);
        }
        
        echo "Assigned batch IDs to " . count($rows) . " existing payroll records.\n";
    }

    echo "Migration complete.\n";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
