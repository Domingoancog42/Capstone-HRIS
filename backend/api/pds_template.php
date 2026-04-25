<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Personal Data Sheet</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: Arial, sans-serif; font-size: 9pt; }
        table { width: 100%; border-collapse: collapse; }
        table, th, td { border: 1px solid #000; }
        th, td { padding: 3px 5px; }
        .header { background-color: #969696; font-weight: bold; text-align: center; }
        .section-title { background-color: #d3d3d3; font-weight: bold; padding: 5px; }
        .label { font-weight: bold; width: 40%; }
        .no-border { border: none; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .italic { font-style: italic; font-size: 8pt; }
    </style>
</head>
<body>
    <table>
        <!-- HEADER -->
        <tr>
            <td colspan="4" class="header" style="font-size: 11pt; padding: 10px;">
                CS FORM NO. 212<br>
                PERSONAL DATA SHEET
            </td>
        </tr>
        
        <!-- I. PERSONAL INFORMATION -->
        <tr>
            <td colspan="4" class="section-title">I. PERSONAL INFORMATION</td>
        </tr>
        <tr>
            <td class="label">SURNAME</td>
            <td colspan="3"><?= strtoupper($employee['lastname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">FIRST NAME</td>
            <td colspan="3"><?= strtoupper($employee['firstname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">MIDDLE NAME</td>
            <td colspan="3"><?= strtoupper($employee['middlename'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">DATE OF BIRTH</td>
            <td><?= date('m/d/Y', strtotime($employee['birthdate'] ?? '')) ?></td>
            <td class="label">PLACE OF BIRTH</td>
            <td><?= $employee['birthplace'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">SEX</td>
            <td><?= $employee['sex'] ?? '' ?></td>
            <td class="label">CIVIL STATUS</td>
            <td><?= $employee['civil_status'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">HEIGHT (m)</td>
            <td><?= $employee['height'] ?? '' ?></td>
            <td class="label">WEIGHT (kg)</td>
            <td><?= $employee['weight'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">BLOOD TYPE</td>
            <td><?= $employee['blood_type'] ?? '' ?></td>
            <td class="label">GSIS ID NO.</td>
            <td><?= $employee['gsis_no'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">PAG-IBIG ID NO.</td>
            <td><?= $employee['pagibig_no'] ?? '' ?></td>
            <td class="label">PHILHEALTH NO.</td>
            <td><?= $employee['philhealth_no'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">SSS NO.</td>
            <td><?= $employee['sss_no'] ?? '' ?></td>
            <td class="label">TIN NO.</td>
            <td><?= $employee['tin_no'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">CITIZENSHIP</td>
            <td colspan="3"><?= $employee['citizenship'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">RESIDENTIAL ADDRESS</td>
            <td colspan="3"><?= $employee['residential_address'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">PERMANENT ADDRESS</td>
            <td colspan="3"><?= $employee['permanent_address'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">TELEPHONE NO.</td>
            <td><?= $employee['telephone'] ?? '' ?></td>
            <td class="label">MOBILE NO.</td>
            <td><?= $employee['mobile'] ?? '' ?></td>
        </tr>
        <tr>
            <td class="label">E-MAIL ADDRESS</td>
            <td colspan="3"><?= $employee['email'] ?? '' ?></td>
        </tr>
        
        <!-- II. FAMILY BACKGROUND -->
        <tr>
            <td colspan="4" class="section-title">II. FAMILY BACKGROUND</td>
        </tr>
        <?php 
        $spouse = array_filter($family, fn($f) => $f['relationship'] == 'Spouse');
        $spouse = reset($spouse);
        ?>
        <tr>
            <td class="label">SPOUSE'S SURNAME</td>
            <td colspan="3"><?= strtoupper($spouse['lastname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">FIRST NAME</td>
            <td colspan="3"><?= strtoupper($spouse['firstname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">OCCUPATION</td>
            <td><?= $spouse['occupation'] ?? '' ?></td>
            <td class="label">EMPLOYER/BUSINESS NAME</td>
            <td><?= $spouse['employer'] ?? '' ?></td>
        </tr>
        
        <?php 
        $father = array_filter($family, fn($f) => $f['relationship'] == 'Father');
        $father = reset($father);
        $mother = array_filter($family, fn($f) => $f['relationship'] == 'Mother');
        $mother = reset($mother);
        ?>
        <tr>
            <td class="label">FATHER'S SURNAME</td>
            <td colspan="3"><?= strtoupper($father['lastname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">FIRST NAME</td>
            <td colspan="3"><?= strtoupper($father['firstname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">MOTHER'S MAIDEN NAME</td>
            <td colspan="3"><?= strtoupper($mother['lastname'] ?? '') ?></td>
        </tr>
        <tr>
            <td class="label">FIRST NAME</td>
            <td colspan="3"><?= strtoupper($mother['firstname'] ?? '') ?></td>
        </tr>
        
        <tr>
            <td colspan="4" class="text-center" style="background-color: #e8e8e8;">
                <strong>NAME of CHILDREN (Write full name and list all)</strong>
            </td>
        </tr>
        <tr>
            <td colspan="3" class="text-center"><strong>NAME</strong></td>
            <td class="text-center"><strong>DATE OF BIRTH (mm/dd/yyyy)</strong></td>
        </tr>
        <?php 
        $children = array_filter($family, fn($f) => $f['relationship'] == 'Child');
        foreach ($children as $child): 
        ?>
        <tr>
            <td colspan="3"><?= $child['firstname'] . ' ' . $child['lastname'] ?></td>
            <td class="text-center"><?= date('m/d/Y', strtotime($child['birthdate'])) ?></td>
        </tr>
        <?php endforeach; ?>
        
        <!-- III. EDUCATIONAL BACKGROUND -->
        <tr>
            <td colspan="4" class="section-title">III. EDUCATIONAL BACKGROUND</td>
        </tr>
        <tr class="text-center">
            <td><strong>LEVEL</strong></td>
            <td><strong>NAME OF SCHOOL</strong></td>
            <td><strong>BASIC EDUCATION/DEGREE/COURSE</strong></td>
            <td><strong>PERIOD OF ATTENDANCE</strong></td>
        </tr>
        <?php foreach ($education as $edu): ?>
        <tr>
            <td><?= $edu['level'] ?></td>
            <td><?= $edu['school_name'] ?></td>
            <td><?= $edu['course'] ?? '' ?></td>
            <td class="text-center"><?= $edu['year_from'] . ' - ' . $edu['year_to'] ?></td>
        </tr>
        <?php endforeach; ?>
        
        <!-- IV. CIVIL SERVICE ELIGIBILITY -->
        <tr>
            <td colspan="4" class="section-title">IV. CIVIL SERVICE ELIGIBILITY</td>
        </tr>
        <tr class="text-center">
            <td><strong>CAREER SERVICE/RA 1080/EXAMINATION/LICENSE</strong></td>
            <td><strong>RATING</strong></td>
            <td><strong>DATE OF EXAMINATION/CONFERMENT</strong></td>
            <td><strong>PLACE OF EXAMINATION/CONFERMENT</strong></td>
        </tr>
        <?php foreach ($eligibility as $elig): ?>
        <tr>
            <td><?= $elig['title'] ?></td>
            <td class="text-center"><?= $elig['rating'] ?? '' ?></td>
            <td class="text-center"><?= date('m/d/Y', strtotime($elig['exam_date'])) ?></td>
            <td><?= $elig['place'] ?></td>
        </tr>
        <?php endforeach; ?>
        
        <!-- V. WORK EXPERIENCE -->
        <tr>
            <td colspan="4" class="section-title">V. WORK EXPERIENCE</td>
        </tr>
        <tr class="text-center">
            <td><strong>INCLUSIVE DATES</strong></td>
            <td><strong>POSITION TITLE</strong></td>
            <td><strong>DEPARTMENT/AGENCY/OFFICE/COMPANY</strong></td>
            <td><strong>MONTHLY SALARY</strong></td>
        </tr>
        <?php foreach ($work_experience as $work): ?>
        <tr>
            <td class="text-center">
                <?= date('m/Y', strtotime($work['date_from'])) ?> - 
                <?= $work['date_to'] ? date('m/Y', strtotime($work['date_to'])) : 'Present' ?>
            </td>
            <td><?= $work['position'] ?></td>
            <td><?= $work['company'] ?></td>
            <td class="text-right"><?= number_format($work['salary'], 2) ?></td>
        </tr>
        <?php endforeach; ?>
        
        <!-- VI. VOLUNTARY WORK -->
        <tr>
            <td colspan="4" class="section-title">VI. VOLUNTARY WORK OR INVOLVEMENT IN CIVIC / NON-GOVERNMENT / PEOPLE / VOLUNTARY ORGANIZATION/S</td>
        </tr>
        <?php foreach ($voluntary_work as $vol): ?>
        <tr>
            <td colspan="2"><?= $vol['organization'] ?></td>
            <td><?= $vol['position'] ?></td>
            <td><?= $vol['hours'] ?> hours</td>
        </tr>
        <?php endforeach; ?>
        
        <!-- VII. LEARNING AND DEVELOPMENT -->
        <tr>
            <td colspan="4" class="section-title">VII. LEARNING AND DEVELOPMENT (L&D) INTERVENTIONS/TRAINING PROGRAMS ATTENDED</td>
        </tr>
        <tr class="text-center">
            <td><strong>TITLE OF LEARNING AND DEVELOPMENT</strong></td>
            <td><strong>INCLUSIVE DATES</strong></td>
            <td><strong>NUMBER OF HOURS</strong></td>
            <td><strong>CONDUCTED/SPONSORED BY</strong></td>
        </tr>
        <?php foreach ($trainings as $training): ?>
        <tr>
            <td><?= $training['title'] ?></td>
            <td class="text-center">
                <?= date('m/d/Y', strtotime($training['date_from'])) ?> - 
                <?= date('m/d/Y', strtotime($training['date_to'])) ?>
            </td>
            <td class="text-center"><?= $training['hours'] ?></td>
            <td><?= $training['sponsor'] ?></td>
        </tr>
        <?php endforeach; ?>
        
        <!-- VIII. OTHER INFORMATION -->
        <tr>
            <td colspan="4" class="section-title">VIII. OTHER INFORMATION</td>
        </tr>
        <tr>
            <td class="label">SPECIAL SKILLS and HOBBIES</td>
            <td colspan="3">
                <?php 
                $skill_list = array_column($skills, 'skill_name');
                echo implode(', ', $skill_list);
                ?>
            </td>
        </tr>
        
        <!-- SIGNATURE -->
        <tr>
            <td colspan="4" style="padding: 30px; text-align: right;">
                <div style="display: inline-block; text-align: center;">
                    <div style="border-top: 1px solid #000; width: 200px; margin-top: 40px;">
                        Signature
                    </div>
                    <div style="margin-top: 10px;">
                        Date: <?= date('F d, Y') ?>
                    </div>
                </div>
            </td>
        </tr>
    </table>
</body>
</html>