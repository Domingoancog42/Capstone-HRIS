<?php
$pdo = new PDO("mysql:host=localhost;dbname=hris", "root", "");
$stmt = $pdo->query("SELECT employee_id FROM employees WHERE employee_id >= 'EMP2026-08' AND employee_id <= 'EMP2026-47'");
$ids = [];
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    $ids[] = $row['employee_id'];
}
if ($ids) {
    $pdo->exec("DELETE FROM employees WHERE employee_id IN ('" . implode("','", $ids) . "')");
    echo "Deleted " . count($ids) . " records";
} else {
    echo "No records to delete";
}