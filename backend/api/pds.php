<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/cors.php';
applyCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/connection-pdo.php';
require_once __DIR__ . '/session-guard.php';

$db = $conn;

$method = $_SERVER['REQUEST_METHOD'];
$request_uri = $_SERVER['REQUEST_URI'];

function respondJson(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function getRequestedEmployeeId(string $requestUri): ?int
{
    $employeeId = filter_input(INPUT_GET, 'employee_id', FILTER_VALIDATE_INT);

    if ($employeeId !== false && $employeeId !== null && $employeeId > 0) {
        return $employeeId;
    }

    if (preg_match('#/pds(?:\.php)?/(\d+)(?:/pdf)?$#', $requestUri, $matches) === 1) {
        return (int) $matches[1];
    }

    return null;
}

function shouldGeneratePdf(string $requestUri): bool
{
    if (strtolower(trim((string) ($_GET['format'] ?? ''))) === 'pdf') {
        return true;
    }

    return preg_match('#/pds(?:\.php)?/\d+/pdf$#', $requestUri) === 1;
}

$employee_id = getRequestedEmployeeId($request_uri);

if ($employee_id === null) {
    respondJson(422, [
        'message' => 'A valid employee id is required.',
    ]);
}

// Get Employee PDS Data
if ($method === 'GET' && !shouldGeneratePdf($request_uri)) {
    // Personal Information
    $query = "SELECT * FROM employees WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $employee = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$employee) {
        respondJson(404, [
            'message' => 'Employee record not found.',
        ]);
    }
    
    // Family Background
    $query = "SELECT * FROM employee_family WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $family = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Educational Background
    $query = "SELECT * FROM employee_education WHERE employee_id = :id ORDER BY level";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $education = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Civil Service Eligibility
    $query = "SELECT * FROM employee_eligibility WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $eligibility = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Work Experience
    $query = "SELECT * FROM employee_work_experience WHERE employee_id = :id ORDER BY date_from DESC";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $work_experience = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Voluntary Work
    $query = "SELECT * FROM employee_voluntary_work WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $voluntary_work = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Learning and Development
    $query = "SELECT * FROM employee_trainings WHERE employee_id = :id ORDER BY date_from DESC";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $trainings = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Other Information
    $query = "SELECT * FROM employee_skills WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $skills = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Compile all data
    $pds_data = array(
        'personal_info' => $employee,
        'family' => $family,
        'education' => $education,
        'eligibility' => $eligibility,
        'work_experience' => $work_experience,
        'voluntary_work' => $voluntary_work,
        'trainings' => $trainings,
        'skills' => $skills
    );
    
    http_response_code(200);
    echo json_encode($pds_data);
    exit;
}

// Generate PDF
if ($method === 'GET' && shouldGeneratePdf($request_uri)) {
    $query = "SELECT * FROM employees WHERE id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $employee = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$employee) {
        respondJson(404, [
            'message' => 'Employee record not found.',
        ]);
    }

    $query = "SELECT * FROM employee_family WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $family = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $query = "SELECT * FROM employee_education WHERE employee_id = :id ORDER BY level";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $education = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $query = "SELECT * FROM employee_eligibility WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $eligibility = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $query = "SELECT * FROM employee_work_experience WHERE employee_id = :id ORDER BY date_from DESC";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $work_experience = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $query = "SELECT * FROM employee_voluntary_work WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $voluntary_work = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $query = "SELECT * FROM employee_trainings WHERE employee_id = :id ORDER BY date_from DESC";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $trainings = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $query = "SELECT * FROM employee_skills WHERE employee_id = :id";
    $stmt = $db->prepare($query);
    $stmt->bindParam(':id', $employee_id);
    $stmt->execute();
    $skills = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    $composerAutoloadPath = dirname(__DIR__) . '/vendor/autoload.php';

    if (!is_file($composerAutoloadPath)) {
        respondJson(500, [
            'message' => 'PDF generation is not available because Dompdf is not installed.',
        ]);
    }

    require_once $composerAutoloadPath;
    
    ob_start();
    include __DIR__ . '/pds_template.php';
    $html = ob_get_clean();
    
    $dompdf = new \Dompdf\Dompdf();
    $dompdf->loadHtml($html);
    $dompdf->setPaper('A4', 'portrait');
    $dompdf->render();
    $dompdf->stream("PDS_" . ($employee['lastname'] ?? $employee['last_name'] ?? 'employee') . ".pdf", array("Attachment" => 0));
    exit;
}

respondJson(405, [
    'message' => 'Method not allowed.',
]);
?>
