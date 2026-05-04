<?php
$pdo = new PDO("mysql:host=localhost;dbname=hris", "root", "");
$stmt = $pdo->query("SELECT employee_id, first_name, employment_status FROM employees WHERE employee_id >= 'EMP2026-08' ORDER BY employee_id");
while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
    echo $row['employee_id'] . ' - ' . $row['first_name'] . ' - ' . $row['employment_status'] . "\n";
}