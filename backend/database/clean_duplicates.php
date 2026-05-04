<?php
$pdo = new PDO("mysql:host=localhost;dbname=hris", "root", "");
$pdo->exec("DELETE FROM employees WHERE employee_id IN ('EMP2026-08', 'EMP2026-09', 'EMP2026-10')");
echo "Deleted test records";