-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Apr 21, 2026 at 06:40 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `hris`
--

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `actor_id` int(10) UNSIGNED DEFAULT NULL,
  `actor_name` varchar(150) DEFAULT NULL,
  `actor_role` varchar(100) DEFAULT NULL,
  `category` varchar(50) NOT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(100) DEFAULT NULL,
  `entity_id` varchar(100) DEFAULT NULL,
  `summary` varchar(255) NOT NULL,
  `details_json` longtext DEFAULT NULL,
  `ip_address` varchar(64) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES
(1, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-19 23:02:28'),
(2, 1, 'admin', 'Admin', 'performance', 'opcr.record.created', 'opcr_record', '1', 'An OPCR record was created.', '{\"office_name\":\"Finance & Administrative Management\",\"period_label\":\"Annual\",\"status\":\"draft\"}', '::1', '2026-04-19 23:46:53'),
(3, 3, 'adsqweqwe', 'HR Head', 'auth', 'login.success', 'user', '3', 'A user signed in successfully.', '{\"username\":\"adsqweqwe\"}', '::1', '2026-04-20 00:05:28'),
(4, 3, 'adsqweqwe', 'HR Head', 'auth', 'password.forced-change', 'user', '3', 'A user changed their password on first login.', '{\"username\":\"adsqweqwe\"}', '::1', '2026-04-20 00:05:39'),
(5, 3, 'adsqweqwe', 'HR Head', 'performance', 'opcr.record.created', 'opcr_record', '2', 'An OPCR record was created.', '{\"office_name\":\"s\",\"period_label\":\"Annual\",\"status\":\"draft\"}', '::1', '2026-04-20 00:08:20'),
(6, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 00:09:44'),
(7, 1, 'admin', 'Admin', 'performance', 'opcr.item.created', 'opcr_item', '1', 'An OPCR line item was created.', '{\"opcr_record_id\":2,\"program_title\":\"s\"}', '::1', '2026-04-20 00:17:08'),
(8, 1, 'admin', 'Admin', 'performance', 'opcr.item.created', 'opcr_item', '2', 'An OPCR line item was created.', '{\"opcr_record_id\":2,\"program_title\":\"asdasdqqweqwe\"}', '::1', '2026-04-20 00:22:22'),
(9, 3, 'adsqweqwe', 'Employee', 'auth', 'login.failed', 'user', '3', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"adsqweqwe\"}', '::1', '2026-04-20 00:26:39'),
(10, 3, 'adsqweqwe', 'Employee', 'auth', 'login.failed', 'user', '3', 'A login attempt failed.', '{\"failed_attempts\":2,\"locked_until\":null,\"username\":\"adsqweqwe\"}', '::1', '2026-04-20 00:26:39'),
(11, 3, 'adsqweqwe', 'Employee', 'auth', 'login.success', 'user', '3', 'A user signed in successfully.', '{\"username\":\"adsqweqwe\"}', '::1', '2026-04-20 00:26:43'),
(12, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 01:14:58'),
(13, 1, 'admin', 'Admin', 'performance', 'opcr.record.submitted', 'opcr_record', '2', 'An OPCR record was submitted.', '{\"status\":\"submitted\"}', '::1', '2026-04-20 01:18:25'),
(14, 1, 'admin', 'Admin', 'performance', 'opcr.record.reviewed', 'opcr_record', '2', 'An OPCR record was reviewed.', '{\"status\":\"reviewed\"}', '::1', '2026-04-20 01:18:31'),
(15, 1, 'admin', 'Admin', 'performance', 'opcr.record.approved', 'opcr_record', '2', 'An OPCR record was approved.', '{\"status\":\"approved\"}', '::1', '2026-04-20 01:18:31'),
(16, NULL, NULL, NULL, 'auth', 'login.failed', 'login_identifier', 'EMP2026-02!Aa', 'A login attempt failed for an unknown username or email.', '{\"identifier\":\"EMP2026-02!Aa\"}', '::1', '2026-04-20 01:33:18'),
(17, NULL, NULL, NULL, 'auth', 'login.failed', 'login_identifier', 'EMP2026-02!Aa', 'A login attempt failed for an unknown username or email.', '{\"identifier\":\"EMP2026-02!Aa\"}', '::1', '2026-04-20 01:33:20'),
(18, NULL, NULL, NULL, 'auth', 'login.failed', 'login_identifier', 'asd@gmail.com', 'A login attempt failed for an unknown username or email.', '{\"identifier\":\"asd@gmail.com\"}', '::1', '2026-04-20 01:33:28'),
(19, NULL, NULL, NULL, 'auth', 'login.failed', 'login_identifier', 'asd@gmail.com', 'A login attempt failed for an unknown username or email.', '{\"identifier\":\"asd@gmail.com\"}', '::1', '2026-04-20 01:33:29'),
(20, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 01:33:34'),
(21, 1, 'admin', 'Admin', 'performance', 'opcr.record.created', 'opcr_record', '3', 'An OPCR record was created.', '{\"office_name\":\"Finance & Administrative Management\",\"period_label\":\"Annual\",\"status\":\"draft\"}', '::1', '2026-04-20 01:41:03'),
(22, 1, 'admin', 'Admin', 'performance', 'opcr.item.created', 'opcr_item', '3', 'An OPCR line item was created.', '{\"opcr_record_id\":3,\"program_title\":\"bobo\"}', '::1', '2026-04-20 01:41:31'),
(23, 1, 'admin', 'Admin', 'backup', 'backup.created', 'backup', 'hris-sql-backup-33-tables-20260420-024107.sql', 'A manual SQL backup was created.', '{\"backup_format\":\"sql\",\"record_count\":299,\"table_count\":33,\"tables\":[\"user_password_metadata\",\"password_reset_codes\",\"role_permissions\",\"roles\",\"status\",\"settings\",\"user_permissions\",\"users\",\"designations\",\"divisions\",\"employees\",\"leave_balance\",\"leave_types\",\"compensatory\",\"dtr\",\"leave_request\",\"pass_slips\",\"travel_orders\",\"gsis\",\"hdmf\",\"loan_payments\",\"loans\",\"other_deduction\",\"phic\",\"payroll_deduction\",\"payroll\",\"tax\",\"certificate_templates\",\"employee_certificates\",\"opcr_items\",\"opcr_records\",\"rewards\",\"audit_logs\"]}', '::1', '2026-04-20 02:41:07'),
(24, 1, 'admin', 'Admin', 'security', 'settings.updated', 'settings', 'security', 'Security settings were updated.', '{\"settings\":{\"backup_auto_enabled\":1,\"backup_frequency\":\"daily\",\"backup_retention_count\":30,\"backup_schedule_time\":\"02:00\",\"backup_scope_tables\":\"all\",\"compensatory_limit\":0,\"leave_request_limit\":0,\"lockout_duration_minutes\":15,\"max_login_attempts\":5,\"pass_slip_limit\":0,\"password_expiry_days\":90,\"password_max_length\":64,\"password_min_category_count\":3,\"password_min_length\":8,\"password_reset_expiry_minutes\":15,\"session_timeout_minutes\":30,\"travel_order_limit\":0}}', '::1', '2026-04-20 02:42:34'),
(25, 1, 'admin', 'Admin', 'security', 'settings.updated', 'settings', 'security', 'Security settings were updated.', '{\"settings\":{\"backup_auto_enabled\":1,\"backup_frequency\":\"daily\",\"backup_retention_count\":30,\"backup_schedule_time\":\"10:45\",\"backup_scope_tables\":\"all\",\"compensatory_limit\":0,\"leave_request_limit\":0,\"lockout_duration_minutes\":15,\"max_login_attempts\":5,\"pass_slip_limit\":0,\"password_expiry_days\":90,\"password_max_length\":64,\"password_min_category_count\":3,\"password_min_length\":8,\"password_reset_expiry_minutes\":15,\"session_timeout_minutes\":30,\"travel_order_limit\":0}}', '::1', '2026-04-20 02:43:29'),
(26, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-20 02:45:51'),
(27, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":2,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-20 02:45:56'),
(28, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":3,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-20 02:45:59'),
(29, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":4,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-20 02:46:05'),
(30, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 02:46:12'),
(31, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.success', 'user', '5', 'A user signed in successfully.', '{\"username\":\"adswqeqw\"}', '::1', '2026-04-20 02:47:12'),
(32, 5, 'adswqeqw', 'Regional Director', 'auth', 'password.forced-change', 'user', '5', 'A user changed their password on first login.', '{\"username\":\"adswqeqw\"}', '::1', '2026-04-20 02:47:22'),
(33, 2, 'sada', 'Regional Director', 'auth', 'login.failed', 'user', '2', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"sada\"}', '::1', '2026-04-20 02:49:35'),
(34, 2, 'sada', 'Regional Director', 'auth', 'login.success', 'user', '2', 'A user signed in successfully.', '{\"username\":\"sada\"}', '::1', '2026-04-20 02:49:42'),
(35, 2, 'sada', 'Regional Director', 'auth', 'password.forced-change', 'user', '2', 'A user changed their password on first login.', '{\"username\":\"sada\"}', '::1', '2026-04-20 02:49:52'),
(36, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 02:50:10'),
(37, 2, 'sada', 'Regional Director', 'auth', 'login.failed', 'user', '2', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"sada\"}', '::1', '2026-04-20 02:51:44'),
(38, 2, 'sada', 'Regional Director', 'auth', 'login.success', 'user', '2', 'A user signed in successfully.', '{\"username\":\"sada\"}', '::1', '2026-04-20 02:51:50'),
(39, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 02:52:02'),
(40, 2, 'sada', 'Regional Director', 'auth', 'login.success', 'user', '2', 'A user signed in successfully.', '{\"username\":\"sada\"}', '::1', '2026-04-20 02:53:43'),
(41, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 02:54:55'),
(42, 2, 'sada', 'Regional Director', 'auth', 'login.failed', 'user', '2', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"sada\"}', '::1', '2026-04-20 03:26:10'),
(43, 2, 'sada', 'Regional Director', 'auth', 'login.success', 'user', '2', 'A user signed in successfully.', '{\"username\":\"sada\"}', '::1', '2026-04-20 03:26:15'),
(44, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.success', 'user', '5', 'A user signed in successfully.', '{\"username\":\"adswqeqw\"}', '::1', '2026-04-20 03:29:34'),
(45, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 03:29:51'),
(46, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 04:03:46'),
(47, 7, 'bobo', 'Employee', 'auth', 'login.failed', 'user', '7', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"bobo\"}', '::1', '2026-04-20 04:55:39'),
(48, 7, 'bobo', 'Employee', 'auth', 'login.failed', 'user', '7', 'A login attempt failed.', '{\"failed_attempts\":2,\"locked_until\":null,\"username\":\"bobo\"}', '::1', '2026-04-20 04:55:50'),
(49, 7, 'bobo', 'Employee', 'auth', 'login.failed', 'user', '7', 'A login attempt failed.', '{\"failed_attempts\":3,\"locked_until\":null,\"username\":\"bobo\"}', '::1', '2026-04-20 04:55:55'),
(50, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-20 04:56:05'),
(51, 7, 'bobo', 'Employee', 'auth', 'password.forced-change', 'user', '7', 'A user changed their password on first login.', '{\"username\":\"bobo\"}', '::1', '2026-04-20 04:56:16'),
(52, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 05:01:03'),
(53, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-20 05:03:44'),
(54, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 06:52:26'),
(55, 1, 'admin', NULL, 'security', 'settings.updated', 'settings', 'security', 'Security settings were updated.', '{\"settings\":{\"backup_auto_enabled\":0,\"backup_frequency\":\"weekly\",\"backup_retention_count\":30,\"backup_schedule_time\":\"02:00\",\"backup_scope_tables\":\"all\",\"compensatory_limit\":0,\"leave_request_limit\":0,\"lockout_duration_minutes\":15,\"math_captcha_enabled\":0,\"max_login_attempts\":5,\"pass_slip_limit\":0,\"password_expiry_days\":90,\"password_max_length\":64,\"password_min_category_count\":3,\"password_min_length\":8,\"password_reset_expiry_minutes\":15,\"session_timeout_minutes\":30,\"travel_order_limit\":0}}', '::1', '2026-04-20 06:52:38'),
(56, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 06:52:45'),
(57, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 07:34:35'),
(58, 1, 'admin', NULL, 'settings', 'division.created', 'division', '11', 'A division was added.', '{\"division\":{\"id\":11,\"name\":\"haha\",\"is_archived\":0}}', '::1', '2026-04-20 08:32:43'),
(59, 1, 'admin', 'Admin', 'profile', 'profile.updated', 'user', '1', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-20 08:41:58'),
(60, 1, 'admin', 'Admin', 'profile', 'profile.updated', 'user', '1', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-20 09:41:59'),
(61, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 21:22:30'),
(62, 1, 'admin', 'Admin', 'backup', 'backup.created', 'backup', 'hris-sql-backup-33-tables-20260420-213209.sql', 'A manual SQL backup was created.', '{\"backup_format\":\"sql\",\"record_count\":367,\"table_count\":33,\"tables\":[\"user_password_metadata\",\"password_reset_codes\",\"role_permissions\",\"roles\",\"status\",\"settings\",\"user_permissions\",\"users\",\"designations\",\"divisions\",\"employees\",\"leave_balance\",\"leave_types\",\"compensatory\",\"dtr\",\"leave_request\",\"pass_slips\",\"travel_orders\",\"gsis\",\"hdmf\",\"loan_payments\",\"loans\",\"other_deduction\",\"phic\",\"payroll_deduction\",\"payroll\",\"tax\",\"certificate_templates\",\"employee_certificates\",\"opcr_items\",\"opcr_records\",\"rewards\",\"audit_logs\"]}', '::1', '2026-04-20 21:32:09'),
(63, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-20 22:19:42'),
(64, 1, 'admin', NULL, 'security', 'settings.updated', 'settings', 'security', 'Security settings were updated.', '{\"settings\":{\"backup_auto_enabled\":1,\"backup_frequency\":\"daily\",\"backup_retention_count\":30,\"backup_schedule_time\":\"08:20\",\"backup_scope_tables\":\"all\",\"compensatory_limit\":0,\"leave_request_limit\":0,\"lockout_duration_minutes\":15,\"math_captcha_enabled\":0,\"max_login_attempts\":5,\"pass_slip_limit\":0,\"password_expiry_days\":90,\"password_max_length\":64,\"password_min_category_count\":3,\"password_min_length\":8,\"password_reset_expiry_minutes\":15,\"session_timeout_minutes\":30,\"travel_order_limit\":0}}', '::1', '2026-04-21 00:19:30'),
(65, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 00:36:34'),
(66, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-21 00:37:34'),
(67, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 00:38:49'),
(68, 3, 'adsqweqwe', 'HR Head', 'auth', 'login.failed', 'user', '3', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"adsqweqwe\"}', '::1', '2026-04-21 00:39:40'),
(69, 3, 'adsqweqwe', 'HR Head', 'auth', 'login.failed', 'user', '3', 'A login attempt failed.', '{\"failed_attempts\":2,\"locked_until\":null,\"username\":\"adsqweqwe\"}', '::1', '2026-04-21 00:39:42'),
(70, 3, 'adsqweqwe', 'HR Head', 'auth', 'login.success', 'user', '3', 'A user signed in successfully.', '{\"username\":\"adsqweqwe\"}', '::1', '2026-04-21 00:39:46'),
(71, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 00:40:28'),
(72, 3, 'adsqweqwe', 'HR Head', 'auth', 'login.success', 'user', '3', 'A user signed in successfully.', '{\"username\":\"adsqweqwe\"}', '::1', '2026-04-21 00:41:10'),
(73, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 00:41:52'),
(74, 9, 'hrr', 'HR Head', 'auth', 'login.success', 'user', '9', 'A user signed in successfully.', '{\"username\":\"hrr\"}', '::1', '2026-04-21 00:43:57'),
(75, 9, 'hrr', 'HR Head', 'auth', 'password.forced-change', 'user', '9', 'A user changed their password on first login.', '{\"username\":\"hrr\"}', '::1', '2026-04-21 00:44:05'),
(76, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 00:44:44'),
(77, 7, 'bobo', 'Employee', 'auth', 'login.failed', 'user', '7', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"bobo\"}', '::1', '2026-04-21 00:45:33'),
(78, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-21 00:45:37'),
(79, 9, 'hrr', 'HR Head', 'auth', 'login.success', 'user', '9', 'A user signed in successfully.', '{\"username\":\"hrr\"}', '::1', '2026-04-21 00:46:26'),
(80, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.failed', 'user', '5', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"adswqeqw\"}', '::1', '2026-04-21 01:03:04'),
(81, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.success', 'user', '5', 'A user signed in successfully.', '{\"username\":\"adswqeqw\"}', '::1', '2026-04-21 01:03:07'),
(82, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 01:04:51'),
(83, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 01:29:29'),
(84, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.failed', 'user', '5', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"adswqeqw\"}', '::1', '2026-04-21 01:29:40'),
(85, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.success', 'user', '5', 'A user signed in successfully.', '{\"username\":\"adswqeqw\"}', '::1', '2026-04-21 01:29:44'),
(86, 5, 'adswqeqw', 'Regional Director', 'profile', 'profile.updated', 'user', '5', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-21 01:31:41'),
(87, 9, 'hrr', 'HR Head', 'auth', 'login.success', 'user', '9', 'A user signed in successfully.', '{\"username\":\"hrr\"}', '::1', '2026-04-21 01:32:16'),
(88, 9, 'hrr', 'HR Head', 'profile', 'profile.updated', 'user', '9', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-21 01:32:28'),
(89, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 01:33:40'),
(90, 4, 'baba', 'Regional Director', 'auth', 'login.lockout-triggered', 'user', '4', 'An account was temporarily locked after repeated failed logins.', '{\"failed_attempts\":0,\"locked_until\":\"2026-04-21 01:48:59\",\"username\":\"baba\"}', '::1', '2026-04-21 01:33:59'),
(91, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-21 01:34:07'),
(92, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":2,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-21 01:34:11'),
(93, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":3,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-21 01:34:13'),
(94, 4, 'baba', 'Regional Director', 'auth', 'login.failed', 'user', '4', 'A login attempt failed.', '{\"failed_attempts\":4,\"locked_until\":null,\"username\":\"baba\"}', '::1', '2026-04-21 01:34:17'),
(95, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 01:34:23'),
(96, 10, 'rddd', 'Regional Director', 'auth', 'login.success', 'user', '10', 'A user signed in successfully.', '{\"username\":\"rddd\"}', '::1', '2026-04-21 01:35:27'),
(97, 10, 'rddd', 'Regional Director', 'auth', 'password.forced-change', 'user', '10', 'A user changed their password on first login.', '{\"username\":\"rddd\"}', '::1', '2026-04-21 01:35:34'),
(98, 10, 'rddd', 'Regional Director', 'profile', 'profile.updated', 'user', '10', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-21 01:35:48'),
(99, 10, 'rddd', 'Regional Director', 'profile', 'profile.updated', 'user', '10', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-21 01:36:17'),
(100, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 01:45:39'),
(101, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-21 01:46:02'),
(102, 7, 'bobo', 'Employee', 'profile', 'profile.updated', 'user', '7', 'A user updated their profile details.', '{\"email_changed\":false,\"has_employee_record\":true,\"password_changed\":false}', '::1', '2026-04-21 01:46:16'),
(103, 9, 'hrr', 'HR Head', 'auth', 'login.success', 'user', '9', 'A user signed in successfully.', '{\"username\":\"hrr\"}', '::1', '2026-04-21 01:46:46'),
(104, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.failed', 'user', '5', 'A login attempt failed.', '{\"failed_attempts\":1,\"locked_until\":null,\"username\":\"adswqeqw\"}', '::1', '2026-04-21 01:47:16'),
(105, 5, 'adswqeqw', 'Regional Director', 'auth', 'login.success', 'user', '5', 'A user signed in successfully.', '{\"username\":\"adswqeqw\"}', '::1', '2026-04-21 01:47:20'),
(106, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 03:03:28'),
(107, NULL, NULL, NULL, 'auth', 'login.failed', 'login_identifier', 'domingo@gmail.com', 'A login attempt failed for an unknown username or email.', '{\"identifier\":\"domingo@gmail.com\"}', '::1', '2026-04-21 03:10:45'),
(108, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 03:10:53'),
(109, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-21 03:11:10'),
(110, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 03:11:54'),
(111, 7, 'bobo', 'Employee', 'auth', 'login.success', 'user', '7', 'A user signed in successfully.', '{\"username\":\"bobo\"}', '::1', '2026-04-21 03:12:32'),
(112, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 03:13:14'),
(113, 11, 'domingo.ancog42', 'Employee', 'auth', 'login.two-factor.sent', 'user', '11', 'A login verification code was sent.', '{\"email\":\"domingo.ancog42@gmail.com\",\"username\":\"domingo.ancog42\",\"expires_in_minutes\":10}', '::1', '2026-04-21 03:48:48'),
(114, 11, 'domingo.ancog42', 'Employee', 'auth', 'login.success', 'user', '11', 'A user signed in successfully.', '{\"username\":\"domingo.ancog42\"}', '::1', '2026-04-21 03:49:12'),
(115, 11, 'domingo.ancog42', 'Employee', 'auth', 'password.forced-change', 'user', '11', 'A user changed their password on first login.', '{\"username\":\"domingo.ancog42\"}', '::1', '2026-04-21 03:49:29'),
(116, 11, 'domingo.ancog42', 'Employee', 'auth', 'login.two-factor.sent', 'user', '11', 'A login verification code was sent.', '{\"email\":\"domingo.ancog42@gmail.com\",\"username\":\"domingo.ancog42\",\"expires_in_minutes\":10}', '::1', '2026-04-21 03:49:43'),
(117, 11, 'domingo.ancog42', 'Employee', 'auth', 'login.success', 'user', '11', 'A user signed in successfully.', '{\"username\":\"domingo.ancog42\"}', '::1', '2026-04-21 03:49:58'),
(118, 1, 'admin', 'Admin', 'auth', 'login.success', 'user', '1', 'A user signed in successfully.', '{\"username\":\"admin\"}', '::1', '2026-04-21 04:12:35');

-- --------------------------------------------------------

--
-- Table structure for table `backup_archives`
--

CREATE TABLE `backup_archives` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `backup_name` varchar(255) NOT NULL,
  `backup_type` varchar(50) NOT NULL DEFAULT 'manual',
  `backup_format` varchar(20) NOT NULL DEFAULT 'json',
  `backup_payload` longtext NOT NULL,
  `file_size_bytes` bigint(20) UNSIGNED NOT NULL DEFAULT 0,
  `table_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `record_count` bigint(20) UNSIGNED NOT NULL DEFAULT 0,
  `included_tables_json` longtext DEFAULT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'success',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `backup_archives`
--

INSERT INTO `backup_archives` (`id`, `backup_name`, `backup_type`, `backup_format`, `backup_payload`, `file_size_bytes`, `table_count`, `record_count`, `included_tables_json`, `status`, `created_at`) VALUES
(1, 'hris-sql-backup-33-tables-20260420-024107.sql', 'manual', 'sql', '{\"created_at\":\"2026-04-20T02:41:07+00:00\",\"database\":\"hris\",\"format\":\"sql\",\"record_count\":299,\"sql\":\"-- HRIS SQL data backup\\r\\n-- Database: hris\\r\\n-- Created at (UTC): 2026-04-20T02:41:07+00:00\\r\\n-- Tables: user_password_metadata, password_reset_codes, role_permissions, roles, status, settings, user_permissions, users, designations, divisions, employees, leave_balance, leave_types, compensatory, dtr, leave_request, pass_slips, travel_orders, gsis, hdmf, loan_payments, loans, other_deduction, phic, payroll_deduction, payroll, tax, certificate_templates, employee_certificates, opcr_items, opcr_records, rewards, audit_logs\\r\\n\\r\\nSET FOREIGN_KEY_CHECKS = 0;\\r\\n\\r\\n--\\r\\n-- Table: user_password_metadata\\r\\n--\\r\\nDELETE FROM `user_password_metadata`;\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (2, \'2026-04-20 00:04:42\');\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (3, \'2026-04-20 00:05:39\');\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (4, \'2026-04-20 01:32:57\');\\r\\n\\r\\n--\\r\\n-- Table: password_reset_codes\\r\\n--\\r\\nDELETE FROM `password_reset_codes`;\\r\\n\\r\\n--\\r\\n-- Table: role_permissions\\r\\n--\\r\\nDELETE FROM `role_permissions`;\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (1, 1, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (2, 5, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (3, 4, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (4, 2, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (5, 3, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (6, 6, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (7, 1, \'User Management\', \'User Management\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (8, 5, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (9, 4, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (10, 2, \'User Management\', \'User Management\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (11, 3, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (12, 6, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (13, 1, \'Permissions\', \'Permissions\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (14, 5, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (15, 4, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (16, 2, \'Permissions\', \'Permissions\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (17, 3, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (18, 6, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (19, 1, \'Settings\', \'Settings\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (20, 5, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (21, 4, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (22, 2, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (23, 3, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (24, 6, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (25, 1, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (26, 5, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (27, 4, \'Employee Management\', \'Employee Management\', \'Employee Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (28, 2, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (29, 3, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (30, 6, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (31, 1, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (32, 5, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (33, 4, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (34, 2, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (35, 3, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (36, 6, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (37, 1, \'My DTR\', \'My DTR\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (38, 5, \'My DTR\', \'My DTR\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (39, 4, \'My DTR\', \'My DTR\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (40, 2, \'My DTR\', \'My DTR\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (41, 3, \'My DTR\', \'My DTR\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (42, 6, \'My DTR\', \'My DTR\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (43, 1, \'Leave Management\', \'Leave Management\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (44, 5, \'Leave Management\', \'Leave Management\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (45, 4, \'Leave Management\', \'Leave Management\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (46, 2, \'Leave Management\', \'Leave Management\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (47, 3, \'Leave Management\', \'Leave Management\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (48, 6, \'Leave Management\', \'Leave Management\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (49, 1, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (50, 5, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (51, 4, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (52, 2, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (53, 3, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (54, 6, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (55, 1, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (56, 5, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (57, 4, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (58, 2, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (59, 3, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (60, 6, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (61, 1, \'Payroll\', \'Payroll Management\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (62, 5, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (63, 4, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (64, 2, \'Payroll\', \'Payroll Management\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (65, 3, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (66, 6, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (67, 1, \'My Payslip\', \'My Payslip\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (68, 5, \'My Payslip\', \'My Payslip\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (69, 4, \'My Payslip\', \'My Payslip\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (70, 2, \'My Payslip\', \'My Payslip\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (71, 3, \'My Payslip\', \'My Payslip\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (72, 6, \'My Payslip\', \'My Payslip\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (73, 1, \'Reports\', \'Reports & Analytics\', \'Reports\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (74, 5, \'Reports\', \'Reports & Analytics\', \'Reports\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (75, 4, \'Reports\', \'Reports & Analytics\', \'Reports\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (76, 2, \'Reports\', \'Reports & Analytics\', \'Reports\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (77, 3, \'Reports\', \'Reports & Analytics\', \'Reports\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (78, 6, \'Reports\', \'Reports & Analytics\', \'Reports\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (79, 1, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (80, 5, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (81, 4, \'Approval\', \'Approval Center\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (82, 2, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (83, 3, \'Approval\', \'Approval Center\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (84, 6, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (85, 1, \'Loan\', \'Loan Management\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (86, 5, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (87, 4, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (88, 2, \'Loan\', \'Loan Management\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (89, 3, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (90, 6, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (91, 1, \'My Loan\', \'My Loan Requests\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (92, 5, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (93, 4, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (94, 2, \'My Loan\', \'My Loan Requests\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (95, 3, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (96, 6, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (97, 1, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (98, 5, \'Profile\', \'My Profile\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (99, 4, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (100, 2, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (101, 3, \'Profile\', \'My Profile\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (102, 6, \'Profile\', \'My Profile\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (103, 1, \'Service Record\', \'Service Record\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (104, 5, \'Service Record\', \'Service Record\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (105, 4, \'Service Record\', \'Service Record\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (106, 2, \'Service Record\', \'Service Record\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (107, 3, \'Service Record\', \'Service Record\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (108, 6, \'Service Record\', \'Service Record\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (109, 1, \'Audit Logs\', \'Audit Logs\', \'System\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (110, 5, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (111, 4, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (112, 2, \'Audit Logs\', \'Audit Logs\', \'System\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (113, 3, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (114, 6, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (115, 1, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (116, 5, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (117, 4, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (118, 2, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (119, 3, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (120, 6, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (121, 1, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (122, 5, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (123, 4, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (124, 2, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (125, 3, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (126, 6, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (127, 1, \'Request\', \'Request Management\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (128, 5, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (129, 4, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (130, 2, \'Request\', \'Request Management\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (131, 3, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (132, 6, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (133, 1, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (134, 5, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (135, 4, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (136, 2, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (137, 3, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (138, 6, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (139, 1, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (140, 5, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (141, 4, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (142, 2, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (143, 3, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (144, 6, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (145, 1, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (146, 5, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (147, 4, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (148, 2, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (149, 3, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (150, 6, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (151, 1, \'IPCR\', \'IPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (152, 5, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (153, 4, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (154, 2, \'IPCR\', \'IPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (155, 3, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (156, 6, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (157, 1, \'OPCR\', \'OPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (158, 5, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (159, 4, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (160, 2, \'OPCR\', \'OPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (161, 3, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (162, 6, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: roles\\r\\n--\\r\\nDELETE FROM `roles`;\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (1, \'Admin\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (2, \'HR Head\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (3, \'HR Staff\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (4, \'Employee\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (5, \'Chief\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (6, \'Regional Director\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: status\\r\\n--\\r\\nDELETE FROM `status`;\\r\\nINSERT INTO `status` (`id`, `name`, `created_at`) VALUES (1, \'Pending\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `status` (`id`, `name`, `created_at`) VALUES (2, \'Active\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `status` (`id`, `name`, `created_at`) VALUES (3, \'Inactive\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: settings\\r\\n--\\r\\nDELETE FROM `settings`;\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_auto_enabled\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_frequency\', \'weekly\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_retention_count\', \'30\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_schedule_time\', \'02:00\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_scope_tables\', \'all\', \'2026-04-20 10:24:53\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'compensatory_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'leave_request_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'lockout_duration_minutes\', \'15\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'max_login_attempts\', \'5\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_expiry_days\', \'90\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_max_length\', \'64\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_min_category_count\', \'3\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_min_length\', \'8\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_reset_expiry_minutes\', \'15\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'pass_slip_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'security_runtime_state\', \'{}\', \'2026-04-20 08:26:43\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'session_timeout_minutes\', \'30\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'travel_order_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\n\\r\\n--\\r\\n-- Table: user_permissions\\r\\n--\\r\\nDELETE FROM `user_permissions`;\\r\\n\\r\\n--\\r\\n-- Table: users\\r\\n--\\r\\nDELETE FROM `users`;\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (1, \'admin\', \'admin@hris.local\', \'$2y$10$Yuv7HYKJp2tI4rR86d.D1.1dVEg4mJXez25q.Ax\\/ixp\\/49yyWvPK2\', 1, 2, 0, 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (2, \'sada\', \'rd@gmail.com\', \'$2y$10$xc20gNXbvMzlnhX\\/4X3uNu8wmxo4ASsWUBnbmjX3Y.\\/dXl7fIzFE2\', 6, 2, 1, 0, \'2026-04-20 08:04:42\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (3, \'adsqweqwe\', \'hr@gmail.com\', \'$2y$10$7cuK88QmkSjZqJfyjV6Ii.AyYE5i46T78o01awNCVOL9.Fi7.8qz2\', 4, 2, 0, 0, \'2026-04-20 08:05:00\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (4, \'baba\', \'baba@gmail.com\', \'$2y$10$JIjNCblLDsrg4Nd0iFyale58ZjRgSI9ht6Hyq68T5FbqlGk0NSkSO\', 6, 2, 1, 0, \'2026-04-20 09:32:57\');\\r\\n\\r\\n--\\r\\n-- Table: designations\\r\\n--\\r\\nDELETE FROM `designations`;\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (1, 1, \'accountant\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (2, 1, \'Accounting Clerk\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (3, 1, \'accounting supervisor\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (4, 1, \'administrative aide\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (5, 1, \'administrative assistant\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (6, 1, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (7, 1, \'Administrative Assistant II\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (8, 1, \'Administrative Assistant III\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (9, 1, \'chief administrative officer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (10, 1, \'HR Officer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (11, 1, \'hr staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (12, 1, \'support staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (13, 2, \'Science Research Specialist II\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (14, 2, \'Cartographer II\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (15, 2, \'Engineer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (16, 2, \'field staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (17, 2, \'unit head\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (18, 2, \'division chief\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (19, 2, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (20, 3, \'Engineer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (21, 3, \'Engineer V\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (22, 3, \'field staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (23, 3, \'unit head\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (24, 3, \'division chief\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (25, 3, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (26, 4, \'Engineer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (27, 4, \'Engineer V\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (28, 4, \'field staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (29, 4, \'unit head\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (30, 4, \'division chief\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (31, 4, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (32, 5, \'regional director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (33, 5, \'assistant regional director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (34, 5, \'OIC Regional Director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (35, 5, \'administrative assistant\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (36, 5, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (37, 5, \'support staff\', 0, \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: divisions\\r\\n--\\r\\nDELETE FROM `divisions`;\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (1, \'Finance & Administrative Management\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (2, \'Geosciences\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (3, \'Mine Management Division\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (4, \'Mine Safety, Environment and Social Development Division\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (5, \'Office of the Regional Director\', 0, \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: employees\\r\\n--\\r\\nDELETE FROM `employees`;\\r\\nINSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES (1, \'EMP2026-01\', \'Admin\', NULL, \'User\', NULL, NULL, NULL, NULL, NULL, NULL, \'admin@hris.local\', NULL, NULL, NULL, 1, 1, NULL, NULL, NULL, \'Active\', 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:26:54\', \'2026-04-20 09:26:54\');\\r\\nINSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES (2, \'EMP2026-02\', \'sad\', \'sd\', \'s\', \'2026-04-20\', \'Casicallan Sur\', \'Gattaran\', \'Cagayan\', \'3508\', \'Male\', \'baba@gmail.com\', \'09356484521\', NULL, NULL, 1, 4, \'10000.00\', \'Monthly\', \'2026-04-20\', \'Active\', 0, \'Permanent\', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:32:49\', \'2026-04-20 09:32:49\');\\r\\n\\r\\n--\\r\\n-- Table: leave_balance\\r\\n--\\r\\nDELETE FROM `leave_balance`;\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (1, 1, \'Vacation Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 09:26:56\', \'2026-04-20 09:26:56\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (2, 1, \'Sick Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 09:26:56\', \'2026-04-20 09:26:56\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (3, 1, \'Special Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 09:26:56\', \'2026-04-20 09:26:56\');\\r\\n\\r\\n--\\r\\n-- Table: leave_types\\r\\n--\\r\\nDELETE FROM `leave_types`;\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (1, \'Vacation\', \'Leave for rest, recreation, or personal reasons.\', 1, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (2, \'Mandatory\\/Forced Leave\', \'Leave required after using the maximum number of vacation leave credits, as required by policy.\', 2, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (3, \'Sick\', \'Leave for illness, injury, or medical treatment of the employee.\', 3, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (4, \'Maternity\', \'Leave granted to a female employee for childbirth and recovery.\', 4, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (5, \'Paternity\', \'Leave granted to a male employee to support his spouse during childbirth.\', 5, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (6, \'Special Privilege\', \'Leave for personal matters or important family events.\', 6, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (7, \'Solo Parent\', \'Leave granted to employees who are certified solo parents.\', 7, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (8, \'Study\', \'Leave granted for examination or completion of studies.\', 8, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (9, \'10-Day VAWC\', \'Leave granted to victims of violence against women and their children.\', 9, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (10, \'Rehabilitation Privilege\', \'Leave for medical rehabilitation or therapy.\', 10, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (11, \'Special Leave Benefits for Women\', \'Leave granted to women who undergo surgery due to gynecological disorders.\', 11, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (12, \'Special Emergency(Calamity)\', \'Leave granted during natural disasters or calamities.\', 12, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (13, \'Adoption\', NULL, 13, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (14, \'Others\', NULL, 14, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: compensatory\\r\\n--\\r\\nDELETE FROM `compensatory`;\\r\\n\\r\\n--\\r\\n-- Table: dtr\\r\\n--\\r\\nDELETE FROM `dtr`;\\r\\n\\r\\n--\\r\\n-- Table: leave_request\\r\\n--\\r\\nDELETE FROM `leave_request`;\\r\\nINSERT INTO `leave_request` (`leave_id`, `employee_id`, `start_date`, `end_date`, `reason`, `leave_type`, `status`, `hr_head_approved_by`, `hr_head_approved_at`, `approved_by`, `approved_at`, `rejected_by`, `rejected_at`, `approval_pay_type`, `approved_days_with_pay`, `approved_days_without_pay`, `decision_note`, `created_at`) VALUES (1, 1, \'2026-04-20\', \'2026-04-22\', NULL, \'Sick\', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:26:54\');\\r\\n\\r\\n--\\r\\n-- Table: pass_slips\\r\\n--\\r\\nDELETE FROM `pass_slips`;\\r\\n\\r\\n--\\r\\n-- Table: travel_orders\\r\\n--\\r\\nDELETE FROM `travel_orders`;\\r\\n\\r\\n--\\r\\n-- Table: gsis\\r\\n--\\r\\nDELETE FROM `gsis`;\\r\\nINSERT INTO `gsis` (`gsis_id`, `employee_id`, `deduction_month`, `deduction_year`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `mpl`, `mpl_lite`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `gsis` (`gsis_id`, `employee_id`, `deduction_month`, `deduction_year`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `mpl`, `mpl_lite`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: hdmf\\r\\n--\\r\\nDELETE FROM `hdmf`;\\r\\nINSERT INTO `hdmf` (`hdmf_id`, `employee_id`, `deduction_month`, `deduction_year`, `hdmf`, `mpl`, `housing_loan`, `mp2`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `hdmf` (`hdmf_id`, `employee_id`, `deduction_month`, `deduction_year`, `hdmf`, `mpl`, `housing_loan`, `mp2`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: loan_payments\\r\\n--\\r\\nDELETE FROM `loan_payments`;\\r\\n\\r\\n--\\r\\n-- Table: loans\\r\\n--\\r\\nDELETE FROM `loans`;\\r\\n\\r\\n--\\r\\n-- Table: other_deduction\\r\\n--\\r\\nDELETE FROM `other_deduction`;\\r\\nINSERT INTO `other_deduction` (`other_deduction_id`, `employee_id`, `deduction_month`, `deduction_year`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `other_deduction` (`other_deduction_id`, `employee_id`, `deduction_month`, `deduction_year`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: phic\\r\\n--\\r\\nDELETE FROM `phic`;\\r\\nINSERT INTO `phic` (`phic_id`, `employee_id`, `deduction_month`, `deduction_year`, `premium`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `phic` (`phic_id`, `employee_id`, `deduction_month`, `deduction_year`, `premium`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: payroll_deduction\\r\\n--\\r\\nDELETE FROM `payroll_deduction`;\\r\\nINSERT INTO `payroll_deduction` (`payroll_deduction_id`, `payroll_id`, `employee_id`, `gsis_id`, `phic_id`, `hdmf_id`, `other_deduction_id`, `tax_id`, `basic_salary`, `pera`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `gsis_housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `gsis_mpl`, `phic_premium`, `hdmf`, `hdmf_mpl`, `housing_loan`, `mp2`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `wtax`, `total_compensation`, `total_deductions`, `net_pay`, `created_at`, `updated_at`) VALUES (1, 1, 2, 1, 1, 1, 1, 1, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `payroll_deduction` (`payroll_deduction_id`, `payroll_id`, `employee_id`, `gsis_id`, `phic_id`, `hdmf_id`, `other_deduction_id`, `tax_id`, `basic_salary`, `pera`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `gsis_housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `gsis_mpl`, `phic_premium`, `hdmf`, `hdmf_mpl`, `housing_loan`, `mp2`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `wtax`, `total_compensation`, `total_deductions`, `net_pay`, `created_at`, `updated_at`) VALUES (2, 1, 1, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: payroll\\r\\n--\\r\\nDELETE FROM `payroll`;\\r\\nINSERT INTO `payroll` (`payroll_id`, `payroll_month`, `payroll_year`, `division_id`, `period_start`, `period_end`, `generated_by_actor_id`, `generated_by_actor_name`, `generated_by_actor_role`, `generated_at`, `created_at`, `updated_at`) VALUES (1, 4, 2026, 1, \'2026-04-01\', \'2026-04-30\', 1, \'admin\', \'Admin\', \'2026-04-20 01:34:53\', \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: tax\\r\\n--\\r\\nDELETE FROM `tax`;\\r\\nINSERT INTO `tax` (`tax_id`, `employee_id`, `deduction_month`, `deduction_year`, `wtax`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `tax` (`tax_id`, `employee_id`, `deduction_month`, `deduction_year`, `wtax`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\n\\r\\n--\\r\\n-- Table: certificate_templates\\r\\n--\\r\\nDELETE FROM `certificate_templates`;\\r\\n\\r\\n--\\r\\n-- Table: employee_certificates\\r\\n--\\r\\nDELETE FROM `employee_certificates`;\\r\\n\\r\\n--\\r\\n-- Table: opcr_items\\r\\n--\\r\\nDELETE FROM `opcr_items`;\\r\\nINSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES (1, 2, 1, \'s\', \'s\', \'s\', \'2.00\', \'s\', \'Finance & Administrative Management\', \'1.00\', \'1.00\', \'1.00\', \'1.00\', NULL, \'2026-04-20 08:17:08\', \'2026-04-20 08:17:08\');\\r\\nINSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES (2, 2, 2, \'asdasdqqweqwe\', \'ashdkjhqwjkhejkqhkjwehkjqhwejkhkjhaskjdhkjqhwkjehkjqhwkjehqwkjhekjqwhkjehqwkjhejkqwhkejhqwkjehkjqwhjekhqwkjhejkwqhjkehqwkjhejkqwhejkhqwjkhekjqwhejkhqwjkehqwjkhekqhwekhqwkjehjkqhwejkhqwjkehjkqwhekjhqwkjehkqjhwekj\', \'asdqweasdhaskjhdkqwkehh\', \'2.00\', \'asdghqwjkeghqwgehjqwgejhgqwhjgehjqwgehjgqjhweghjqgwjhegqjhwgehjqgwjhegqhjgwehjqgwhejgqhjwgehjqgwehjgqjhwegqhjwgehjqgwehjgqwhjegqhjwgehjwqgehjqwgewgeqhjwewqghjeqwghjeqwghjeqwghjeqwjghqewgqehwjqwegjhqwegjhqewghj\', \'Finance & Administrative Management\', \'1.00\', \'1.00\', \'1.00\', \'1.00\', NULL, \'2026-04-20 08:22:22\', \'2026-04-20 08:22:22\');\\r\\nINSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES (3, 3, 1, \'bobo\', \'asdasd\', \'asd\', \'2.00\', \'asdasd\', \'Finance & Administrative Management\', \'1.00\', \'1.00\', \'2.00\', \'1.00\', NULL, \'2026-04-20 09:41:31\', \'2026-04-20 09:41:31\');\\r\\n\\r\\n--\\r\\n-- Table: opcr_records\\r\\n--\\r\\nDELETE FROM `opcr_records`;\\r\\nINSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES (1, 1, NULL, \'Finance & Administrative Management\', 2026, \'Annual\', \'draft\', \'admin\', \'Admin\', \'dodong\', NULL, NULL, \'bonus\', NULL, NULL, NULL, \'2026-04-20 07:46:53\', \'2026-04-20 07:46:53\');\\r\\nINSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES (2, 3, NULL, \'s\', 2026, \'Annual\', \'approved\', \'adsqweqwe\', \'HR Head\', \'s\', \'s\', \'s\', \'s\', \'2026-04-20 03:18:25\', \'2026-04-20 03:18:31\', \'2026-04-20 03:18:31\', \'2026-04-20 08:08:20\', \'2026-04-20 09:18:31\');\\r\\nINSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES (3, 1, 1, \'Finance & Administrative Management\', 2026, \'Annual\', \'draft\', \'Admin User\', \'accountant\', NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:41:03\', \'2026-04-20 09:41:03\');\\r\\n\\r\\n--\\r\\n-- Table: rewards\\r\\n--\\r\\nDELETE FROM `rewards`;\\r\\n\\r\\n--\\r\\n-- Table: audit_logs\\r\\n--\\r\\nDELETE FROM `audit_logs`;\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (1, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (2, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.created\', \'opcr_record\', \'1\', \'An OPCR record was created.\', \'{\\\\\\\"office_name\\\\\\\":\\\\\\\"Finance & Administrative Management\\\\\\\",\\\\\\\"period_label\\\\\\\":\\\\\\\"Annual\\\\\\\",\\\\\\\"status\\\\\\\":\\\\\\\"draft\\\\\\\"}\', \'::1\', \'2026-04-20 07:46:53\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (3, 3, \'adsqweqwe\', \'HR Head\', \'auth\', \'login.success\', \'user\', \'3\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:05:28\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (4, 3, \'adsqweqwe\', \'HR Head\', \'auth\', \'password.forced-change\', \'user\', \'3\', \'A user changed their password on first login.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:05:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (5, 3, \'adsqweqwe\', \'HR Head\', \'performance\', \'opcr.record.created\', \'opcr_record\', \'2\', \'An OPCR record was created.\', \'{\\\\\\\"office_name\\\\\\\":\\\\\\\"s\\\\\\\",\\\\\\\"period_label\\\\\\\":\\\\\\\"Annual\\\\\\\",\\\\\\\"status\\\\\\\":\\\\\\\"draft\\\\\\\"}\', \'::1\', \'2026-04-20 08:08:20\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (6, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 08:09:44\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (7, 1, \'admin\', \'Admin\', \'performance\', \'opcr.item.created\', \'opcr_item\', \'1\', \'An OPCR line item was created.\', \'{\\\\\\\"opcr_record_id\\\\\\\":2,\\\\\\\"program_title\\\\\\\":\\\\\\\"s\\\\\\\"}\', \'::1\', \'2026-04-20 08:17:08\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (8, 1, \'admin\', \'Admin\', \'performance\', \'opcr.item.created\', \'opcr_item\', \'2\', \'An OPCR line item was created.\', \'{\\\\\\\"opcr_record_id\\\\\\\":2,\\\\\\\"program_title\\\\\\\":\\\\\\\"asdasdqqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:22:22\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (9, 3, \'adsqweqwe\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'3\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:26:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (10, 3, \'adsqweqwe\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'3\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":2,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:26:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (11, 3, \'adsqweqwe\', \'Employee\', \'auth\', \'login.success\', \'user\', \'3\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:26:43\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (12, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 09:14:58\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (13, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.submitted\', \'opcr_record\', \'2\', \'An OPCR record was submitted.\', \'{\\\\\\\"status\\\\\\\":\\\\\\\"submitted\\\\\\\"}\', \'::1\', \'2026-04-20 09:18:25\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (14, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.reviewed\', \'opcr_record\', \'2\', \'An OPCR record was reviewed.\', \'{\\\\\\\"status\\\\\\\":\\\\\\\"reviewed\\\\\\\"}\', \'::1\', \'2026-04-20 09:18:31\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (15, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.approved\', \'opcr_record\', \'2\', \'An OPCR record was approved.\', \'{\\\\\\\"status\\\\\\\":\\\\\\\"approved\\\\\\\"}\', \'::1\', \'2026-04-20 09:18:31\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (16, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'EMP2026-02!Aa\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"EMP2026-02!Aa\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:18\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (17, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'EMP2026-02!Aa\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"EMP2026-02!Aa\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:20\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (18, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'asd@gmail.com\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"asd@gmail.com\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:28\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (19, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'asd@gmail.com\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"asd@gmail.com\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:29\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (20, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:34\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (21, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.created\', \'opcr_record\', \'3\', \'An OPCR record was created.\', \'{\\\\\\\"office_name\\\\\\\":\\\\\\\"Finance & Administrative Management\\\\\\\",\\\\\\\"period_label\\\\\\\":\\\\\\\"Annual\\\\\\\",\\\\\\\"status\\\\\\\":\\\\\\\"draft\\\\\\\"}\', \'::1\', \'2026-04-20 09:41:03\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (22, 1, \'admin\', \'Admin\', \'performance\', \'opcr.item.created\', \'opcr_item\', \'3\', \'An OPCR line item was created.\', \'{\\\\\\\"opcr_record_id\\\\\\\":3,\\\\\\\"program_title\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 09:41:31\');\\r\\n\\r\\nSET FOREIGN_KEY_CHECKS = 1;\",\"table_count\":33,\"tables\":[\"user_password_metadata\",\"password_reset_codes\",\"role_permissions\",\"roles\",\"status\",\"settings\",\"user_permissions\",\"users\",\"designations\",\"divisions\",\"employees\",\"leave_balance\",\"leave_types\",\"compensatory\",\"dtr\",\"leave_request\",\"pass_slips\",\"travel_orders\",\"gsis\",\"hdmf\",\"loan_payments\",\"loans\",\"other_deduction\",\"phic\",\"payroll_deduction\",\"payroll\",\"tax\",\"certificate_templates\",\"employee_certificates\",\"opcr_items\",\"opcr_records\",\"rewards\",\"audit_logs\"],\"version\":2}', 82644, 33, 299, '[\"user_password_metadata\",\"password_reset_codes\",\"role_permissions\",\"roles\",\"status\",\"settings\",\"user_permissions\",\"users\",\"designations\",\"divisions\",\"employees\",\"leave_balance\",\"leave_types\",\"compensatory\",\"dtr\",\"leave_request\",\"pass_slips\",\"travel_orders\",\"gsis\",\"hdmf\",\"loan_payments\",\"loans\",\"other_deduction\",\"phic\",\"payroll_deduction\",\"payroll\",\"tax\",\"certificate_templates\",\"employee_certificates\",\"opcr_items\",\"opcr_records\",\"rewards\",\"audit_logs\"]', 'success', '2026-04-20 02:41:07');
INSERT INTO `backup_archives` (`id`, `backup_name`, `backup_type`, `backup_format`, `backup_payload`, `file_size_bytes`, `table_count`, `record_count`, `included_tables_json`, `status`, `created_at`) VALUES
(2, 'hris-sql-backup-33-tables-20260420-213209.sql', 'manual', 'sql', '{\"created_at\":\"2026-04-20T21:32:09+00:00\",\"database\":\"hris\",\"format\":\"sql\",\"record_count\":367,\"sql\":\"-- HRIS SQL data backup\\r\\n-- Database: hris\\r\\n-- Created at (UTC): 2026-04-20T21:32:09+00:00\\r\\n-- Tables: user_password_metadata, password_reset_codes, role_permissions, roles, status, settings, user_permissions, users, designations, divisions, employees, leave_balance, leave_types, compensatory, dtr, leave_request, pass_slips, travel_orders, gsis, hdmf, loan_payments, loans, other_deduction, phic, payroll_deduction, payroll, tax, certificate_templates, employee_certificates, opcr_items, opcr_records, rewards, audit_logs\\r\\n\\r\\nSET FOREIGN_KEY_CHECKS = 0;\\r\\n\\r\\n--\\r\\n-- Table: user_password_metadata\\r\\n--\\r\\nDELETE FROM `user_password_metadata`;\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (2, \'2026-04-20 02:49:52\');\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (3, \'2026-04-20 00:05:39\');\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (4, \'2026-04-20 01:32:57\');\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (5, \'2026-04-20 02:47:22\');\\r\\nINSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES (7, \'2026-04-20 04:56:16\');\\r\\n\\r\\n--\\r\\n-- Table: password_reset_codes\\r\\n--\\r\\nDELETE FROM `password_reset_codes`;\\r\\n\\r\\n--\\r\\n-- Table: role_permissions\\r\\n--\\r\\nDELETE FROM `role_permissions`;\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (1, 1, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:55\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (2, 5, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (3, 4, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (4, 2, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (5, 3, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (6, 6, \'Dashboard\', \'Dashboard Access\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (7, 1, \'User Management\', \'User Management\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (8, 5, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (9, 4, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (10, 2, \'User Management\', \'User Management\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (11, 3, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (12, 6, \'User Management\', \'User Management\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (13, 1, \'Permissions\', \'Permissions\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (14, 5, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (15, 4, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (16, 2, \'Permissions\', \'Permissions\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (17, 3, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (18, 6, \'Permissions\', \'Permissions\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (19, 1, \'Settings\', \'Settings\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (20, 5, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (21, 4, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (22, 2, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (23, 3, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (24, 6, \'Settings\', \'Settings\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (25, 1, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (26, 5, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (27, 4, \'Employee Management\', \'Employee Management\', \'Employee Management\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (28, 2, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (29, 3, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (30, 6, \'Employee Management\', \'Employee Management\', \'Employee Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"delete\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (31, 1, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (32, 5, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (33, 4, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (34, 2, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (35, 3, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (36, 6, \'DTR\', \'Daily Time Record\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (37, 1, \'My DTR\', \'My DTR\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (38, 5, \'My DTR\', \'My DTR\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (39, 4, \'My DTR\', \'My DTR\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (40, 2, \'My DTR\', \'My DTR\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (41, 3, \'My DTR\', \'My DTR\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (42, 6, \'My DTR\', \'My DTR\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (43, 1, \'Leave Management\', \'Leave Management\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (44, 5, \'Leave Management\', \'Leave Management\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (45, 4, \'Leave Management\', \'Leave Management\', \'Leave & Benefits\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (46, 2, \'Leave Management\', \'Leave Management\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (47, 3, \'Leave Management\', \'Leave Management\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (48, 6, \'Leave Management\', \'Leave Management\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (49, 1, \'My Leave\', \'My Leave Requests\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (50, 5, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (51, 4, \'My Leave\', \'My Leave Requests\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (52, 2, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (53, 3, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (54, 6, \'My Leave\', \'My Leave Requests\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (55, 1, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (56, 5, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (57, 4, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (58, 2, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (59, 3, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (60, 6, \'Attendance\', \'Attendance Records\', \'Time & Attendance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (61, 1, \'Payroll\', \'Payroll Management\', \'Payroll & Finance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (62, 5, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (63, 4, \'Payroll\', \'Payroll Management\', \'Payroll & Finance\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (64, 2, \'Payroll\', \'Payroll Management\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (65, 3, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (66, 6, \'Payroll\', \'Payroll Management\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (67, 1, \'My Payslip\', \'My Payslip\', \'Payroll & Finance\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (68, 5, \'My Payslip\', \'My Payslip\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (69, 4, \'My Payslip\', \'My Payslip\', \'Payroll & Finance\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (70, 2, \'My Payslip\', \'My Payslip\', \'Payroll\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (71, 3, \'My Payslip\', \'My Payslip\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (72, 6, \'My Payslip\', \'My Payslip\', \'Payroll\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (73, 1, \'Reports\', \'Reports & Analytics\', \'Reports & Recognition\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"generate\\\\\\\",\\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (74, 5, \'Reports\', \'Reports & Analytics\', \'Reports\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (75, 4, \'Reports\', \'Reports & Analytics\', \'Reports & Recognition\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"generate\\\\\\\",\\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (76, 2, \'Reports\', \'Reports & Analytics\', \'Reports\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (77, 3, \'Reports\', \'Reports & Analytics\', \'Reports\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (78, 6, \'Reports\', \'Reports & Analytics\', \'Reports\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"generate\\\\\\\", \\\\\\\"export\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (79, 1, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (80, 5, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (81, 4, \'Approval\', \'Approval Center\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (82, 2, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (83, 3, \'Approval\', \'Approval Center\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (84, 6, \'Approval\', \'Approval Center\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"approve\\\\\\\", \\\\\\\"reject\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (85, 1, \'Loan\', \'Loan Management\', \'Payroll & Finance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (86, 5, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (87, 4, \'Loan\', \'Loan Management\', \'Payroll & Finance\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (88, 2, \'Loan\', \'Loan Management\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (89, 3, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (90, 6, \'Loan\', \'Loan Management\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (91, 1, \'My Loan\', \'My Loan Requests\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (92, 5, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (93, 4, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (94, 2, \'My Loan\', \'My Loan Requests\', \'Loans\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (95, 3, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (96, 6, \'My Loan\', \'My Loan Requests\', \'Loans\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (97, 1, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (98, 5, \'Profile\', \'My Profile\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (99, 4, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (100, 2, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (101, 3, \'Profile\', \'My Profile\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (102, 6, \'Profile\', \'My Profile\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (103, 1, \'Service Record\', \'Service Record\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (104, 5, \'Service Record\', \'Service Record\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (105, 4, \'Service Record\', \'Service Record\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (106, 2, \'Service Record\', \'Service Record\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (107, 3, \'Service Record\', \'Service Record\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (108, 6, \'Service Record\', \'Service Record\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (109, 1, \'Audit Logs\', \'Audit Logs\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (110, 5, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (111, 4, \'Audit Logs\', \'Audit Logs\', \'Core Access\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (112, 2, \'Audit Logs\', \'Audit Logs\', \'System\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (113, 3, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (114, 6, \'Audit Logs\', \'Audit Logs\', \'System\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (115, 1, \'Leave Balance\', \'Leave Balance\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (116, 5, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (117, 4, \'Leave Balance\', \'Leave Balance\', \'Leave & Benefits\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (118, 2, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (119, 3, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (120, 6, \'Leave Balance\', \'Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (121, 1, \'My Leave Balance\', \'My Leave Balance\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (122, 5, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (123, 4, \'My Leave Balance\', \'My Leave Balance\', \'Leave & Benefits\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (124, 2, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (125, 3, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (126, 6, \'My Leave Balance\', \'My Leave Balance\', \'Leave Management\', 0, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (127, 1, \'Request\', \'Request Management\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (128, 5, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (129, 4, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (130, 2, \'Request\', \'Request Management\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (131, 3, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (132, 6, \'Request\', \'Request Management\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (133, 1, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (134, 5, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (135, 4, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (136, 2, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (137, 3, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (138, 6, \'Travel Orders\', \'Travel Orders\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (139, 1, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (140, 5, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (141, 4, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (142, 2, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (143, 3, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (144, 6, \'Compensatory Off\', \'Compensatory Off\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (145, 1, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (146, 5, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (147, 4, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (148, 2, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (149, 3, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (150, 6, \'Pass Slips\', \'Pass Slips\', \'Workflow\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"create\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (151, 1, \'IPCR\', \'IPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (152, 5, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (153, 4, \'IPCR\', \'IPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (154, 2, \'IPCR\', \'IPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (155, 3, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (156, 6, \'IPCR\', \'IPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (157, 1, \'OPCR\', \'OPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (158, 5, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (159, 4, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (160, 2, \'OPCR\', \'OPCR\', \'Performance\', 1, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (161, 3, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (162, 6, \'OPCR\', \'OPCR\', \'Performance\', 0, \'[\\\\\\\"view\\\\\\\", \\\\\\\"edit\\\\\\\", \\\\\\\"approve\\\\\\\"]\', \'2026-04-20 07:02:20\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (263, 6, \'Calendar\', \'Calendar\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 10:53:32\', \'2026-04-20 10:53:32\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (272, 6, \'Leave Monetization\', \'Leave Monetization\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 10:53:32\', \'2026-04-20 10:53:32\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (282, 6, \'Rewards and Recognition\', \'Rewards and Recognition\', \'Reports & Recognition\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 10:53:32\', \'2026-04-20 10:53:32\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (291, 1, \'Calendar\', \'Calendar\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 12:53:44\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (300, 1, \'Leave Monetization\', \'Leave Monetization\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 12:53:44\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (310, 1, \'Rewards and Recognition\', \'Rewards and Recognition\', \'Reports & Recognition\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 12:53:44\', \'2026-04-20 12:53:44\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (345, 4, \'Calendar\', \'Calendar\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 13:03:22\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (354, 4, \'Leave Monetization\', \'Leave Monetization\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 13:03:22\', \'2026-04-20 13:03:22\');\\r\\nINSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (364, 4, \'Rewards and Recognition\', \'Rewards and Recognition\', \'Reports & Recognition\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 13:03:22\', \'2026-04-20 13:03:22\');\\r\\n\\r\\n--\\r\\n-- Table: roles\\r\\n--\\r\\nDELETE FROM `roles`;\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (1, \'Admin\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (2, \'HR Head\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (3, \'HR Staff\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (4, \'Employee\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (5, \'Chief\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `roles` (`id`, `name`, `created_at`) VALUES (6, \'Regional Director\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: status\\r\\n--\\r\\nDELETE FROM `status`;\\r\\nINSERT INTO `status` (`id`, `name`, `created_at`) VALUES (1, \'Pending\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `status` (`id`, `name`, `created_at`) VALUES (2, \'Active\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `status` (`id`, `name`, `created_at`) VALUES (3, \'Inactive\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: settings\\r\\n--\\r\\nDELETE FROM `settings`;\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_auto_enabled\', \'0\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_frequency\', \'weekly\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_retention_count\', \'30\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_schedule_time\', \'02:00\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'backup_scope_tables\', \'all\', \'2026-04-20 10:24:53\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'compensatory_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'leave_request_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'lockout_duration_minutes\', \'15\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'math_captcha_enabled\', \'0\', \'2026-04-20 14:52:38\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'max_login_attempts\', \'5\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_expiry_days\', \'90\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_max_length\', \'64\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_min_category_count\', \'3\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_min_length\', \'8\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'password_reset_expiry_minutes\', \'15\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'pass_slip_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'security_runtime_state\', \'{\\\\\\\"4\\\\\\\":{\\\\\\\"failed_attempts\\\\\\\":4,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"last_failed_at\\\\\\\":\\\\\\\"2026-04-20 02:46:05\\\\\\\"}}\', \'2026-04-20 12:56:05\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'session_timeout_minutes\', \'30\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES (\'travel_order_limit\', \'0\', \'2026-04-20 07:02:28\');\\r\\n\\r\\n--\\r\\n-- Table: user_permissions\\r\\n--\\r\\nDELETE FROM `user_permissions`;\\r\\nINSERT INTO `user_permissions` (`id`, `user_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (8, 2, \'Calendar\', \'Calendar\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\"]\', \'2026-04-20 10:51:20\', \'2026-04-20 10:51:20\');\\r\\nINSERT INTO `user_permissions` (`id`, `user_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (9, 2, \'Leave Monetization\', \'Leave Monetization\', \'Leave & Benefits\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"approve\\\\\\\"]\', \'2026-04-20 10:51:20\', \'2026-04-20 10:51:20\');\\r\\nINSERT INTO `user_permissions` (`id`, `user_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (10, 2, \'Rewards and Recognition\', \'Rewards and Recognition\', \'Reports & Recognition\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"create\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 10:51:20\', \'2026-04-20 10:51:20\');\\r\\nINSERT INTO `user_permissions` (`id`, `user_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES (17, 5, \'Profile\', \'My Profile\', \'Core Access\', 1, \'[\\\\\\\"view\\\\\\\",\\\\\\\"edit\\\\\\\"]\', \'2026-04-20 11:31:12\', \'2026-04-20 11:31:12\');\\r\\n\\r\\n--\\r\\n-- Table: users\\r\\n--\\r\\nDELETE FROM `users`;\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (1, \'admin\', \'admin@hris.local\', \'$2y$10$Yuv7HYKJp2tI4rR86d.D1.1dVEg4mJXez25q.Ax\\/ixp\\/49yyWvPK2\', 1, 2, 0, 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (2, \'sada\', \'rd@gmail.com\', \'$2y$10$D3YMRfGr1N29RB6aFVbsIemLtaj22AVKt\\/Omu23AZ2e19Bo1o\\/n5q\', 6, 2, 0, 0, \'2026-04-20 08:04:42\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (3, \'adsqweqwe\', \'hr@gmail.com\', \'$2y$10$7cuK88QmkSjZqJfyjV6Ii.AyYE5i46T78o01awNCVOL9.Fi7.8qz2\', 4, 2, 0, 0, \'2026-04-20 08:05:00\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (4, \'baba\', \'baba@gmail.com\', \'$2y$10$JIjNCblLDsrg4Nd0iFyale58ZjRgSI9ht6Hyq68T5FbqlGk0NSkSO\', 6, 2, 1, 0, \'2026-04-20 09:32:57\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (5, \'adswqeqw\', \'rdd@gmail.com\', \'$2y$10$bo8fNAUgUehVh6txoo4XoOAGyYM3JHX4FsYY4LdyXyrrOdHGnJCIK\', 6, 2, 0, 0, \'2026-04-20 10:46:56\');\\r\\nINSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES (7, \'bobo\', \'bobo@gmail.com\', \'$2y$10$\\/JN9wn0ciTirUlCWTAi0e.AoP3u1v23BSHsLOLdjCxKeySrivx3VG\', 4, 2, 0, 0, \'2026-04-20 11:35:13\');\\r\\n\\r\\n--\\r\\n-- Table: designations\\r\\n--\\r\\nDELETE FROM `designations`;\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (1, 1, \'accountant\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (2, 1, \'Accounting Clerk\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (3, 1, \'accounting supervisor\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (4, 1, \'administrative aide\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (5, 1, \'administrative assistant\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (6, 1, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (7, 1, \'Administrative Assistant II\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (8, 1, \'Administrative Assistant III\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (9, 1, \'chief administrative officer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (10, 1, \'HR Officer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (11, 1, \'hr staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (12, 1, \'support staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (13, 2, \'Science Research Specialist II\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (14, 2, \'Cartographer II\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (15, 2, \'Engineer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (16, 2, \'field staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (17, 2, \'unit head\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (18, 2, \'division chief\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (19, 2, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (20, 3, \'Engineer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (21, 3, \'Engineer V\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (22, 3, \'field staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (23, 3, \'unit head\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (24, 3, \'division chief\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (25, 3, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (26, 4, \'Engineer\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (27, 4, \'Engineer V\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (28, 4, \'field staff\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (29, 4, \'unit head\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (30, 4, \'division chief\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (31, 4, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (32, 5, \'regional director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (33, 5, \'assistant regional director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (34, 5, \'OIC Regional Director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (35, 5, \'administrative assistant\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (36, 5, \'Administrative Assistant I\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES (37, 5, \'support staff\', 0, \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: divisions\\r\\n--\\r\\nDELETE FROM `divisions`;\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (1, \'Finance & Administrative Management\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (2, \'Geosciences\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (3, \'Mine Management Division\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (4, \'Mine Safety, Environment and Social Development Division\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (5, \'Office of the Regional Director\', 0, \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES (11, \'haha\', 0, \'2026-04-20 16:32:43\');\\r\\n\\r\\n--\\r\\n-- Table: employees\\r\\n--\\r\\nDELETE FROM `employees`;\\r\\nINSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `spouse_name`, `spouse_occupation`, `father_name`, `mother_name`, `highest_education`, `school_name`, `education_course`, `year_graduated`, `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `emergency_contact_address`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES (1, \'EMP2026-01\', \'Admin\', NULL, \'User\', NULL, NULL, NULL, NULL, NULL, NULL, \'admin@hris.local\', NULL, NULL, NULL, 1, 1, NULL, NULL, NULL, \'Active\', 0, NULL, 0, NULL, NULL, NULL, \'asd\', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:26:54\', \'2026-04-20 16:41:58\');\\r\\nINSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `spouse_name`, `spouse_occupation`, `father_name`, `mother_name`, `highest_education`, `school_name`, `education_course`, `year_graduated`, `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `emergency_contact_address`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES (2, \'EMP2026-02\', \'sad\', \'sd\', \'s\', \'2026-04-20\', \'Casicallan Sur\', \'Gattaran\', \'Cagayan\', \'3508\', \'Male\', \'baba@gmail.com\', \'09356484521\', NULL, NULL, 1, 4, \'10000.00\', \'Monthly\', \'2026-04-20\', \'Active\', 0, \'Permanent\', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:32:49\', \'2026-04-20 09:32:49\');\\r\\nINSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `spouse_name`, `spouse_occupation`, `father_name`, `mother_name`, `highest_education`, `school_name`, `education_course`, `year_graduated`, `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `emergency_contact_address`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES (3, \'EMP2026-03\', \'sdasdasd\', \'asd\', \'asdasd\', \'2026-04-20\', \'Capiddigan\', \'Gattaran\', \'Cagayan\', \'2912\', \'Male\', \'bobo@gmail.com\', \'09312312312\', NULL, NULL, 1, 10, \'10000.00\', NULL, NULL, \'Active\', 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 11:35:08\', \'2026-04-20 11:35:08\');\\r\\n\\r\\n--\\r\\n-- Table: leave_balance\\r\\n--\\r\\nDELETE FROM `leave_balance`;\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (1, 1, \'Vacation Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 09:26:56\', \'2026-04-20 09:26:56\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (2, 1, \'Sick Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 09:26:56\', \'2026-04-20 09:26:56\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (3, 1, \'Special Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 09:26:56\', \'2026-04-20 09:26:56\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (4, 2, \'Vacation Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 11:04:47\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (5, 2, \'Sick Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 11:04:47\', \'2026-04-20 11:04:47\');\\r\\nINSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES (6, 2, \'Special Leave\', \'10.00\', \'0.00\', 0, \'2026-04-20 11:04:47\', \'2026-04-20 11:04:47\');\\r\\n\\r\\n--\\r\\n-- Table: leave_types\\r\\n--\\r\\nDELETE FROM `leave_types`;\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (1, \'Vacation\', \'Leave for rest, recreation, or personal reasons.\', 1, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (2, \'Mandatory\\/Forced Leave\', \'Leave required after using the maximum number of vacation leave credits, as required by policy.\', 2, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (3, \'Sick\', \'Leave for illness, injury, or medical treatment of the employee.\', 3, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (4, \'Maternity\', \'Leave granted to a female employee for childbirth and recovery.\', 4, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (5, \'Paternity\', \'Leave granted to a male employee to support his spouse during childbirth.\', 5, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (6, \'Special Privilege\', \'Leave for personal matters or important family events.\', 6, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (7, \'Solo Parent\', \'Leave granted to employees who are certified solo parents.\', 7, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (8, \'Study\', \'Leave granted for examination or completion of studies.\', 8, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (9, \'10-Day VAWC\', \'Leave granted to victims of violence against women and their children.\', 9, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (10, \'Rehabilitation Privilege\', \'Leave for medical rehabilitation or therapy.\', 10, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (11, \'Special Leave Benefits for Women\', \'Leave granted to women who undergo surgery due to gynecological disorders.\', 11, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (12, \'Special Emergency(Calamity)\', \'Leave granted during natural disasters or calamities.\', 12, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (13, \'Adoption\', NULL, 13, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\nINSERT INTO `leave_types` (`id`, `name`, `description`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES (14, \'Others\', NULL, 14, 0, \'2026-04-20 07:02:20\', \'2026-04-20 07:02:20\');\\r\\n\\r\\n--\\r\\n-- Table: compensatory\\r\\n--\\r\\nDELETE FROM `compensatory`;\\r\\n\\r\\n--\\r\\n-- Table: dtr\\r\\n--\\r\\nDELETE FROM `dtr`;\\r\\n\\r\\n--\\r\\n-- Table: leave_request\\r\\n--\\r\\nDELETE FROM `leave_request`;\\r\\nINSERT INTO `leave_request` (`leave_id`, `employee_id`, `start_date`, `end_date`, `reason`, `leave_type`, `status`, `hr_head_approved_by`, `hr_head_approved_at`, `approved_by`, `approved_at`, `rejected_by`, `rejected_at`, `approval_pay_type`, `approved_days_with_pay`, `approved_days_without_pay`, `decision_note`, `created_at`) VALUES (1, 1, \'2026-04-20\', \'2026-04-22\', NULL, \'Sick\', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:26:54\');\\r\\n\\r\\n--\\r\\n-- Table: pass_slips\\r\\n--\\r\\nDELETE FROM `pass_slips`;\\r\\n\\r\\n--\\r\\n-- Table: travel_orders\\r\\n--\\r\\nDELETE FROM `travel_orders`;\\r\\n\\r\\n--\\r\\n-- Table: gsis\\r\\n--\\r\\nDELETE FROM `gsis`;\\r\\nINSERT INTO `gsis` (`gsis_id`, `employee_id`, `deduction_month`, `deduction_year`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `mpl`, `mpl_lite`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `gsis` (`gsis_id`, `employee_id`, `deduction_month`, `deduction_year`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `mpl`, `mpl_lite`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `gsis` (`gsis_id`, `employee_id`, `deduction_month`, `deduction_year`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `mpl`, `mpl_lite`, `created_at`, `updated_at`) VALUES (3, 3, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 16:55:06\', \'2026-04-20 16:55:06\');\\r\\n\\r\\n--\\r\\n-- Table: hdmf\\r\\n--\\r\\nDELETE FROM `hdmf`;\\r\\nINSERT INTO `hdmf` (`hdmf_id`, `employee_id`, `deduction_month`, `deduction_year`, `hdmf`, `mpl`, `housing_loan`, `mp2`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `hdmf` (`hdmf_id`, `employee_id`, `deduction_month`, `deduction_year`, `hdmf`, `mpl`, `housing_loan`, `mp2`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `hdmf` (`hdmf_id`, `employee_id`, `deduction_month`, `deduction_year`, `hdmf`, `mpl`, `housing_loan`, `mp2`, `created_at`, `updated_at`) VALUES (3, 3, 4, 2026, 0, 0, 0, 0, \'2026-04-20 16:55:06\', \'2026-04-20 16:55:06\');\\r\\n\\r\\n--\\r\\n-- Table: loan_payments\\r\\n--\\r\\nDELETE FROM `loan_payments`;\\r\\n\\r\\n--\\r\\n-- Table: loans\\r\\n--\\r\\nDELETE FROM `loans`;\\r\\n\\r\\n--\\r\\n-- Table: other_deduction\\r\\n--\\r\\nDELETE FROM `other_deduction`;\\r\\nINSERT INTO `other_deduction` (`other_deduction_id`, `employee_id`, `deduction_month`, `deduction_year`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `other_deduction` (`other_deduction_id`, `employee_id`, `deduction_month`, `deduction_year`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, 0, 0, 0, 0, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `other_deduction` (`other_deduction_id`, `employee_id`, `deduction_month`, `deduction_year`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `created_at`, `updated_at`) VALUES (3, 3, 4, 2026, 0, 0, 0, 0, 0, 0, \'2026-04-20 16:55:06\', \'2026-04-20 16:55:06\');\\r\\n\\r\\n--\\r\\n-- Table: phic\\r\\n--\\r\\nDELETE FROM `phic`;\\r\\nINSERT INTO `phic` (`phic_id`, `employee_id`, `deduction_month`, `deduction_year`, `premium`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `phic` (`phic_id`, `employee_id`, `deduction_month`, `deduction_year`, `premium`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `phic` (`phic_id`, `employee_id`, `deduction_month`, `deduction_year`, `premium`, `created_at`, `updated_at`) VALUES (3, 3, 4, 2026, 0, \'2026-04-20 16:55:06\', \'2026-04-20 16:55:06\');\\r\\n\\r\\n--\\r\\n-- Table: payroll_deduction\\r\\n--\\r\\nDELETE FROM `payroll_deduction`;\\r\\nINSERT INTO `payroll_deduction` (`payroll_deduction_id`, `payroll_id`, `employee_id`, `gsis_id`, `phic_id`, `hdmf_id`, `other_deduction_id`, `tax_id`, `basic_salary`, `pera`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `gsis_housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `gsis_mpl`, `phic_premium`, `hdmf`, `hdmf_mpl`, `housing_loan`, `mp2`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `wtax`, `total_compensation`, `total_deductions`, `net_pay`, `created_at`, `updated_at`) VALUES (9, 1, 3, 3, 3, 3, 3, 3, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, \'2026-04-20 16:55:38\', \'2026-04-20 16:55:38\');\\r\\nINSERT INTO `payroll_deduction` (`payroll_deduction_id`, `payroll_id`, `employee_id`, `gsis_id`, `phic_id`, `hdmf_id`, `other_deduction_id`, `tax_id`, `basic_salary`, `pera`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `gsis_housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `gsis_mpl`, `phic_premium`, `hdmf`, `hdmf_mpl`, `housing_loan`, `mp2`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `wtax`, `total_compensation`, `total_deductions`, `net_pay`, `created_at`, `updated_at`) VALUES (10, 1, 2, 1, 1, 1, 1, 1, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, \'2026-04-20 16:55:38\', \'2026-04-20 16:55:38\');\\r\\nINSERT INTO `payroll_deduction` (`payroll_deduction_id`, `payroll_id`, `employee_id`, `gsis_id`, `phic_id`, `hdmf_id`, `other_deduction_id`, `tax_id`, `basic_salary`, `pera`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `gsis_housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `gsis_mpl`, `phic_premium`, `hdmf`, `hdmf_mpl`, `housing_loan`, `mp2`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `wtax`, `total_compensation`, `total_deductions`, `net_pay`, `created_at`, `updated_at`) VALUES (11, 1, 1, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, \'2026-04-20 16:55:38\', \'2026-04-20 16:55:38\');\\r\\n\\r\\n--\\r\\n-- Table: payroll\\r\\n--\\r\\nDELETE FROM `payroll`;\\r\\nINSERT INTO `payroll` (`payroll_id`, `payroll_month`, `payroll_year`, `division_id`, `period_start`, `period_end`, `generated_by_actor_id`, `generated_by_actor_name`, `generated_by_actor_role`, `generated_at`, `created_at`, `updated_at`) VALUES (1, 4, 2026, 1, \'2026-04-01\', \'2026-04-30\', 1, \'admin\', \'Admin\', \'2026-04-20 08:55:38\', \'2026-04-20 09:34:53\', \'2026-04-20 16:55:38\');\\r\\n\\r\\n--\\r\\n-- Table: tax\\r\\n--\\r\\nDELETE FROM `tax`;\\r\\nINSERT INTO `tax` (`tax_id`, `employee_id`, `deduction_month`, `deduction_year`, `wtax`, `created_at`, `updated_at`) VALUES (1, 2, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `tax` (`tax_id`, `employee_id`, `deduction_month`, `deduction_year`, `wtax`, `created_at`, `updated_at`) VALUES (2, 1, 4, 2026, 0, \'2026-04-20 09:34:53\', \'2026-04-20 09:34:53\');\\r\\nINSERT INTO `tax` (`tax_id`, `employee_id`, `deduction_month`, `deduction_year`, `wtax`, `created_at`, `updated_at`) VALUES (3, 3, 4, 2026, 0, \'2026-04-20 16:55:06\', \'2026-04-20 16:55:06\');\\r\\n\\r\\n--\\r\\n-- Table: certificate_templates\\r\\n--\\r\\nDELETE FROM `certificate_templates`;\\r\\n\\r\\n--\\r\\n-- Table: employee_certificates\\r\\n--\\r\\nDELETE FROM `employee_certificates`;\\r\\n\\r\\n--\\r\\n-- Table: opcr_items\\r\\n--\\r\\nDELETE FROM `opcr_items`;\\r\\nINSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES (1, 2, 1, \'s\', \'s\', \'s\', \'2.00\', \'s\', \'Finance & Administrative Management\', \'1.00\', \'1.00\', \'1.00\', \'1.00\', NULL, \'2026-04-20 08:17:08\', \'2026-04-20 08:17:08\');\\r\\nINSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES (2, 2, 2, \'asdasdqqweqwe\', \'ashdkjhqwjkhejkqhkjwehkjqhwejkhkjhaskjdhkjqhwkjehkjqhwkjehqwkjhekjqwhkjehqwkjhejkqwhkejhqwkjehkjqwhjekhqwkjhejkwqhjkehqwkjhejkqwhejkhqwjkhekjqwhejkhqwjkehqwjkhekqhwekhqwkjehjkqhwejkhqwjkehjkqwhekjhqwkjehkqjhwekj\', \'asdqweasdhaskjhdkqwkehh\', \'2.00\', \'asdghqwjkeghqwgehjqwgejhgqwhjgehjqwgehjgqjhweghjqgwjhegqjhwgehjqgwjhegqhjgwehjqgwhejgqhjwgehjqgwehjgqjhwegqhjwgehjqgwehjgqwhjegqhjwgehjwqgehjqwgewgeqhjwewqghjeqwghjeqwghjeqwghjeqwjghqewgqehwjqwegjhqwegjhqewghj\', \'Finance & Administrative Management\', \'1.00\', \'1.00\', \'1.00\', \'1.00\', NULL, \'2026-04-20 08:22:22\', \'2026-04-20 08:22:22\');\\r\\nINSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES (3, 3, 1, \'bobo\', \'asdasd\', \'asd\', \'2.00\', \'asdasd\', \'Finance & Administrative Management\', \'1.00\', \'1.00\', \'2.00\', \'1.00\', NULL, \'2026-04-20 09:41:31\', \'2026-04-20 09:41:31\');\\r\\n\\r\\n--\\r\\n-- Table: opcr_records\\r\\n--\\r\\nDELETE FROM `opcr_records`;\\r\\nINSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES (1, 1, NULL, \'Finance & Administrative Management\', 2026, \'Annual\', \'draft\', \'admin\', \'Admin\', \'dodong\', NULL, NULL, \'bonus\', NULL, NULL, NULL, \'2026-04-20 07:46:53\', \'2026-04-20 07:46:53\');\\r\\nINSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES (2, 3, NULL, \'s\', 2026, \'Annual\', \'approved\', \'adsqweqwe\', \'HR Head\', \'s\', \'s\', \'s\', \'s\', \'2026-04-20 03:18:25\', \'2026-04-20 03:18:31\', \'2026-04-20 03:18:31\', \'2026-04-20 08:08:20\', \'2026-04-20 09:18:31\');\\r\\nINSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES (3, 1, 1, \'Finance & Administrative Management\', 2026, \'Annual\', \'draft\', \'Admin User\', \'accountant\', NULL, NULL, NULL, NULL, NULL, NULL, NULL, \'2026-04-20 09:41:03\', \'2026-04-20 09:41:03\');\\r\\n\\r\\n--\\r\\n-- Table: rewards\\r\\n--\\r\\nDELETE FROM `rewards`;\\r\\n\\r\\n--\\r\\n-- Table: audit_logs\\r\\n--\\r\\nDELETE FROM `audit_logs`;\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (1, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 07:02:28\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (2, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.created\', \'opcr_record\', \'1\', \'An OPCR record was created.\', \'{\\\\\\\"office_name\\\\\\\":\\\\\\\"Finance & Administrative Management\\\\\\\",\\\\\\\"period_label\\\\\\\":\\\\\\\"Annual\\\\\\\",\\\\\\\"status\\\\\\\":\\\\\\\"draft\\\\\\\"}\', \'::1\', \'2026-04-20 07:46:53\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (3, 3, \'adsqweqwe\', \'HR Head\', \'auth\', \'login.success\', \'user\', \'3\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:05:28\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (4, 3, \'adsqweqwe\', \'HR Head\', \'auth\', \'password.forced-change\', \'user\', \'3\', \'A user changed their password on first login.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:05:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (5, 3, \'adsqweqwe\', \'HR Head\', \'performance\', \'opcr.record.created\', \'opcr_record\', \'2\', \'An OPCR record was created.\', \'{\\\\\\\"office_name\\\\\\\":\\\\\\\"s\\\\\\\",\\\\\\\"period_label\\\\\\\":\\\\\\\"Annual\\\\\\\",\\\\\\\"status\\\\\\\":\\\\\\\"draft\\\\\\\"}\', \'::1\', \'2026-04-20 08:08:20\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (6, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 08:09:44\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (7, 1, \'admin\', \'Admin\', \'performance\', \'opcr.item.created\', \'opcr_item\', \'1\', \'An OPCR line item was created.\', \'{\\\\\\\"opcr_record_id\\\\\\\":2,\\\\\\\"program_title\\\\\\\":\\\\\\\"s\\\\\\\"}\', \'::1\', \'2026-04-20 08:17:08\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (8, 1, \'admin\', \'Admin\', \'performance\', \'opcr.item.created\', \'opcr_item\', \'2\', \'An OPCR line item was created.\', \'{\\\\\\\"opcr_record_id\\\\\\\":2,\\\\\\\"program_title\\\\\\\":\\\\\\\"asdasdqqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:22:22\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (9, 3, \'adsqweqwe\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'3\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:26:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (10, 3, \'adsqweqwe\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'3\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":2,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:26:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (11, 3, \'adsqweqwe\', \'Employee\', \'auth\', \'login.success\', \'user\', \'3\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adsqweqwe\\\\\\\"}\', \'::1\', \'2026-04-20 08:26:43\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (12, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 09:14:58\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (13, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.submitted\', \'opcr_record\', \'2\', \'An OPCR record was submitted.\', \'{\\\\\\\"status\\\\\\\":\\\\\\\"submitted\\\\\\\"}\', \'::1\', \'2026-04-20 09:18:25\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (14, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.reviewed\', \'opcr_record\', \'2\', \'An OPCR record was reviewed.\', \'{\\\\\\\"status\\\\\\\":\\\\\\\"reviewed\\\\\\\"}\', \'::1\', \'2026-04-20 09:18:31\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (15, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.approved\', \'opcr_record\', \'2\', \'An OPCR record was approved.\', \'{\\\\\\\"status\\\\\\\":\\\\\\\"approved\\\\\\\"}\', \'::1\', \'2026-04-20 09:18:31\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (16, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'EMP2026-02!Aa\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"EMP2026-02!Aa\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:18\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (17, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'EMP2026-02!Aa\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"EMP2026-02!Aa\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:20\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (18, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'asd@gmail.com\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"asd@gmail.com\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:28\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (19, NULL, NULL, NULL, \'auth\', \'login.failed\', \'login_identifier\', \'asd@gmail.com\', \'A login attempt failed for an unknown username or email.\', \'{\\\\\\\"identifier\\\\\\\":\\\\\\\"asd@gmail.com\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:29\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (20, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 09:33:34\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (21, 1, \'admin\', \'Admin\', \'performance\', \'opcr.record.created\', \'opcr_record\', \'3\', \'An OPCR record was created.\', \'{\\\\\\\"office_name\\\\\\\":\\\\\\\"Finance & Administrative Management\\\\\\\",\\\\\\\"period_label\\\\\\\":\\\\\\\"Annual\\\\\\\",\\\\\\\"status\\\\\\\":\\\\\\\"draft\\\\\\\"}\', \'::1\', \'2026-04-20 09:41:03\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (22, 1, \'admin\', \'Admin\', \'performance\', \'opcr.item.created\', \'opcr_item\', \'3\', \'An OPCR line item was created.\', \'{\\\\\\\"opcr_record_id\\\\\\\":3,\\\\\\\"program_title\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 09:41:31\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (23, 1, \'admin\', \'Admin\', \'backup\', \'backup.created\', \'backup\', \'hris-sql-backup-33-tables-20260420-024107.sql\', \'A manual SQL backup was created.\', \'{\\\\\\\"backup_format\\\\\\\":\\\\\\\"sql\\\\\\\",\\\\\\\"record_count\\\\\\\":299,\\\\\\\"table_count\\\\\\\":33,\\\\\\\"tables\\\\\\\":[\\\\\\\"user_password_metadata\\\\\\\",\\\\\\\"password_reset_codes\\\\\\\",\\\\\\\"role_permissions\\\\\\\",\\\\\\\"roles\\\\\\\",\\\\\\\"status\\\\\\\",\\\\\\\"settings\\\\\\\",\\\\\\\"user_permissions\\\\\\\",\\\\\\\"users\\\\\\\",\\\\\\\"designations\\\\\\\",\\\\\\\"divisions\\\\\\\",\\\\\\\"employees\\\\\\\",\\\\\\\"leave_balance\\\\\\\",\\\\\\\"leave_types\\\\\\\",\\\\\\\"compensatory\\\\\\\",\\\\\\\"dtr\\\\\\\",\\\\\\\"leave_request\\\\\\\",\\\\\\\"pass_slips\\\\\\\",\\\\\\\"travel_orders\\\\\\\",\\\\\\\"gsis\\\\\\\",\\\\\\\"hdmf\\\\\\\",\\\\\\\"loan_payments\\\\\\\",\\\\\\\"loans\\\\\\\",\\\\\\\"other_deduction\\\\\\\",\\\\\\\"phic\\\\\\\",\\\\\\\"payroll_deduction\\\\\\\",\\\\\\\"payroll\\\\\\\",\\\\\\\"tax\\\\\\\",\\\\\\\"certificate_templates\\\\\\\",\\\\\\\"employee_certificates\\\\\\\",\\\\\\\"opcr_items\\\\\\\",\\\\\\\"opcr_records\\\\\\\",\\\\\\\"rewards\\\\\\\",\\\\\\\"audit_logs\\\\\\\"]}\', \'::1\', \'2026-04-20 10:41:07\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (24, 1, \'admin\', \'Admin\', \'security\', \'settings.updated\', \'settings\', \'security\', \'Security settings were updated.\', \'{\\\\\\\"settings\\\\\\\":{\\\\\\\"backup_auto_enabled\\\\\\\":1,\\\\\\\"backup_frequency\\\\\\\":\\\\\\\"daily\\\\\\\",\\\\\\\"backup_retention_count\\\\\\\":30,\\\\\\\"backup_schedule_time\\\\\\\":\\\\\\\"02:00\\\\\\\",\\\\\\\"backup_scope_tables\\\\\\\":\\\\\\\"all\\\\\\\",\\\\\\\"compensatory_limit\\\\\\\":0,\\\\\\\"leave_request_limit\\\\\\\":0,\\\\\\\"lockout_duration_minutes\\\\\\\":15,\\\\\\\"max_login_attempts\\\\\\\":5,\\\\\\\"pass_slip_limit\\\\\\\":0,\\\\\\\"password_expiry_days\\\\\\\":90,\\\\\\\"password_max_length\\\\\\\":64,\\\\\\\"password_min_category_count\\\\\\\":3,\\\\\\\"password_min_length\\\\\\\":8,\\\\\\\"password_reset_expiry_minutes\\\\\\\":15,\\\\\\\"session_timeout_minutes\\\\\\\":30,\\\\\\\"travel_order_limit\\\\\\\":0}}\', \'::1\', \'2026-04-20 10:42:34\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (25, 1, \'admin\', \'Admin\', \'security\', \'settings.updated\', \'settings\', \'security\', \'Security settings were updated.\', \'{\\\\\\\"settings\\\\\\\":{\\\\\\\"backup_auto_enabled\\\\\\\":1,\\\\\\\"backup_frequency\\\\\\\":\\\\\\\"daily\\\\\\\",\\\\\\\"backup_retention_count\\\\\\\":30,\\\\\\\"backup_schedule_time\\\\\\\":\\\\\\\"10:45\\\\\\\",\\\\\\\"backup_scope_tables\\\\\\\":\\\\\\\"all\\\\\\\",\\\\\\\"compensatory_limit\\\\\\\":0,\\\\\\\"leave_request_limit\\\\\\\":0,\\\\\\\"lockout_duration_minutes\\\\\\\":15,\\\\\\\"max_login_attempts\\\\\\\":5,\\\\\\\"pass_slip_limit\\\\\\\":0,\\\\\\\"password_expiry_days\\\\\\\":90,\\\\\\\"password_max_length\\\\\\\":64,\\\\\\\"password_min_category_count\\\\\\\":3,\\\\\\\"password_min_length\\\\\\\":8,\\\\\\\"password_reset_expiry_minutes\\\\\\\":15,\\\\\\\"session_timeout_minutes\\\\\\\":30,\\\\\\\"travel_order_limit\\\\\\\":0}}\', \'::1\', \'2026-04-20 10:43:29\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (26, 4, \'baba\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'4\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"baba\\\\\\\"}\', \'::1\', \'2026-04-20 10:45:51\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (27, 4, \'baba\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'4\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":2,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"baba\\\\\\\"}\', \'::1\', \'2026-04-20 10:45:56\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (28, 4, \'baba\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'4\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":3,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"baba\\\\\\\"}\', \'::1\', \'2026-04-20 10:45:59\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (29, 4, \'baba\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'4\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":4,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"baba\\\\\\\"}\', \'::1\', \'2026-04-20 10:46:05\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (30, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 10:46:12\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (31, 5, \'adswqeqw\', \'Regional Director\', \'auth\', \'login.success\', \'user\', \'5\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adswqeqw\\\\\\\"}\', \'::1\', \'2026-04-20 10:47:12\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (32, 5, \'adswqeqw\', \'Regional Director\', \'auth\', \'password.forced-change\', \'user\', \'5\', \'A user changed their password on first login.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adswqeqw\\\\\\\"}\', \'::1\', \'2026-04-20 10:47:22\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (33, 2, \'sada\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'2\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 10:49:35\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (34, 2, \'sada\', \'Regional Director\', \'auth\', \'login.success\', \'user\', \'2\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 10:49:42\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (35, 2, \'sada\', \'Regional Director\', \'auth\', \'password.forced-change\', \'user\', \'2\', \'A user changed their password on first login.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 10:49:52\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (36, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 10:50:10\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (37, 2, \'sada\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'2\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 10:51:44\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (38, 2, \'sada\', \'Regional Director\', \'auth\', \'login.success\', \'user\', \'2\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 10:51:50\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (39, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 10:52:02\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (40, 2, \'sada\', \'Regional Director\', \'auth\', \'login.success\', \'user\', \'2\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 10:53:43\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (41, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 10:54:55\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (42, 2, \'sada\', \'Regional Director\', \'auth\', \'login.failed\', \'user\', \'2\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 11:26:10\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (43, 2, \'sada\', \'Regional Director\', \'auth\', \'login.success\', \'user\', \'2\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"sada\\\\\\\"}\', \'::1\', \'2026-04-20 11:26:15\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (44, 5, \'adswqeqw\', \'Regional Director\', \'auth\', \'login.success\', \'user\', \'5\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"adswqeqw\\\\\\\"}\', \'::1\', \'2026-04-20 11:29:34\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (45, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 11:29:51\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (46, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 12:03:46\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (47, 7, \'bobo\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'7\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":1,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 12:55:39\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (48, 7, \'bobo\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'7\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":2,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 12:55:50\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (49, 7, \'bobo\', \'Employee\', \'auth\', \'login.failed\', \'user\', \'7\', \'A login attempt failed.\', \'{\\\\\\\"failed_attempts\\\\\\\":3,\\\\\\\"locked_until\\\\\\\":null,\\\\\\\"username\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 12:55:55\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (50, 7, \'bobo\', \'Employee\', \'auth\', \'login.success\', \'user\', \'7\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 12:56:05\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (51, 7, \'bobo\', \'Employee\', \'auth\', \'password.forced-change\', \'user\', \'7\', \'A user changed their password on first login.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 12:56:16\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (52, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 13:01:03\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (53, 7, \'bobo\', \'Employee\', \'auth\', \'login.success\', \'user\', \'7\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"bobo\\\\\\\"}\', \'::1\', \'2026-04-20 13:03:44\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (54, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 14:52:26\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (55, 1, \'admin\', NULL, \'security\', \'settings.updated\', \'settings\', \'security\', \'Security settings were updated.\', \'{\\\\\\\"settings\\\\\\\":{\\\\\\\"backup_auto_enabled\\\\\\\":0,\\\\\\\"backup_frequency\\\\\\\":\\\\\\\"weekly\\\\\\\",\\\\\\\"backup_retention_count\\\\\\\":30,\\\\\\\"backup_schedule_time\\\\\\\":\\\\\\\"02:00\\\\\\\",\\\\\\\"backup_scope_tables\\\\\\\":\\\\\\\"all\\\\\\\",\\\\\\\"compensatory_limit\\\\\\\":0,\\\\\\\"leave_request_limit\\\\\\\":0,\\\\\\\"lockout_duration_minutes\\\\\\\":15,\\\\\\\"math_captcha_enabled\\\\\\\":0,\\\\\\\"max_login_attempts\\\\\\\":5,\\\\\\\"pass_slip_limit\\\\\\\":0,\\\\\\\"password_expiry_days\\\\\\\":90,\\\\\\\"password_max_length\\\\\\\":64,\\\\\\\"password_min_category_count\\\\\\\":3,\\\\\\\"password_min_length\\\\\\\":8,\\\\\\\"password_reset_expiry_minutes\\\\\\\":15,\\\\\\\"session_timeout_minutes\\\\\\\":30,\\\\\\\"travel_order_limit\\\\\\\":0}}\', \'::1\', \'2026-04-20 14:52:38\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (56, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 14:52:45\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (57, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-20 15:34:35\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (58, 1, \'admin\', NULL, \'settings\', \'division.created\', \'division\', \'11\', \'A division was added.\', \'{\\\\\\\"division\\\\\\\":{\\\\\\\"id\\\\\\\":11,\\\\\\\"name\\\\\\\":\\\\\\\"haha\\\\\\\",\\\\\\\"is_archived\\\\\\\":0}}\', \'::1\', \'2026-04-20 16:32:43\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (59, 1, \'admin\', \'Admin\', \'profile\', \'profile.updated\', \'user\', \'1\', \'A user updated their profile details.\', \'{\\\\\\\"email_changed\\\\\\\":false,\\\\\\\"has_employee_record\\\\\\\":true,\\\\\\\"password_changed\\\\\\\":false}\', \'::1\', \'2026-04-20 16:41:58\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (60, 1, \'admin\', \'Admin\', \'profile\', \'profile.updated\', \'user\', \'1\', \'A user updated their profile details.\', \'{\\\\\\\"email_changed\\\\\\\":false,\\\\\\\"has_employee_record\\\\\\\":true,\\\\\\\"password_changed\\\\\\\":false}\', \'::1\', \'2026-04-20 17:41:59\');\\r\\nINSERT INTO `audit_logs` (`id`, `actor_id`, `actor_name`, `actor_role`, `category`, `action`, `entity_type`, `entity_id`, `summary`, `details_json`, `ip_address`, `created_at`) VALUES (61, 1, \'admin\', \'Admin\', \'auth\', \'login.success\', \'user\', \'1\', \'A user signed in successfully.\', \'{\\\\\\\"username\\\\\\\":\\\\\\\"admin\\\\\\\"}\', \'::1\', \'2026-04-21 05:22:30\');\\r\\n\\r\\nSET FOREIGN_KEY_CHECKS = 1;\",\"table_count\":33,\"tables\":[\"user_password_metadata\",\"password_reset_codes\",\"role_permissions\",\"roles\",\"status\",\"settings\",\"user_permissions\",\"users\",\"designations\",\"divisions\",\"employees\",\"leave_balance\",\"leave_types\",\"compensatory\",\"dtr\",\"leave_request\",\"pass_slips\",\"travel_orders\",\"gsis\",\"hdmf\",\"loan_payments\",\"loans\",\"other_deduction\",\"phic\",\"payroll_deduction\",\"payroll\",\"tax\",\"certificate_templates\",\"employee_certificates\",\"opcr_items\",\"opcr_records\",\"rewards\",\"audit_logs\"],\"version\":2}', 108542, 33, 367, '[\"user_password_metadata\",\"password_reset_codes\",\"role_permissions\",\"roles\",\"status\",\"settings\",\"user_permissions\",\"users\",\"designations\",\"divisions\",\"employees\",\"leave_balance\",\"leave_types\",\"compensatory\",\"dtr\",\"leave_request\",\"pass_slips\",\"travel_orders\",\"gsis\",\"hdmf\",\"loan_payments\",\"loans\",\"other_deduction\",\"phic\",\"payroll_deduction\",\"payroll\",\"tax\",\"certificate_templates\",\"employee_certificates\",\"opcr_items\",\"opcr_records\",\"rewards\",\"audit_logs\"]', 'success', '2026-04-20 21:32:09');

-- --------------------------------------------------------

--
-- Table structure for table `certificate_templates`
--

CREATE TABLE `certificate_templates` (
  `id` int(10) UNSIGNED NOT NULL,
  `template_name` varchar(180) NOT NULL,
  `template_design_json` longtext NOT NULL,
  `created_by` varchar(150) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `compensatory`
--

CREATE TABLE `compensatory` (
  `cto_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `hours_applied` decimal(5,2) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `approved_by` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejected_by` int(10) UNSIGNED DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `compensatory`
--

INSERT INTO `compensatory` (`cto_id`, `employee_id`, `hours_applied`, `start_date`, `end_date`, `status`, `approved_by`, `approved_at`, `rejected_by`, `rejected_at`, `created_at`) VALUES
(1, 3, 4.00, '2026-04-21', '2026-04-23', 2, 9, '2026-04-21 03:02:51', NULL, NULL, '2026-04-21 00:46:17');

-- --------------------------------------------------------

--
-- Table structure for table `designations`
--

CREATE TABLE `designations` (
  `id` int(10) UNSIGNED NOT NULL,
  `division_id` int(10) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `designations`
--

INSERT INTO `designations` (`id`, `division_id`, `name`, `is_archived`, `created_at`) VALUES
(1, 1, 'accountant', 0, '2026-04-19 23:02:20'),
(2, 1, 'Accounting Clerk', 0, '2026-04-19 23:02:20'),
(3, 1, 'accounting supervisor', 0, '2026-04-19 23:02:20'),
(4, 1, 'administrative aide', 0, '2026-04-19 23:02:20'),
(5, 1, 'administrative assistant', 0, '2026-04-19 23:02:20'),
(6, 1, 'Administrative Assistant I', 0, '2026-04-19 23:02:20'),
(7, 1, 'Administrative Assistant II', 0, '2026-04-19 23:02:20'),
(8, 1, 'Administrative Assistant III', 0, '2026-04-19 23:02:20'),
(9, 1, 'chief administrative officer', 0, '2026-04-19 23:02:20'),
(10, 1, 'HR Officer', 0, '2026-04-19 23:02:20'),
(11, 1, 'hr staff', 0, '2026-04-19 23:02:20'),
(12, 1, 'support staff', 0, '2026-04-19 23:02:20'),
(13, 2, 'Science Research Specialist II', 0, '2026-04-19 23:02:20'),
(14, 2, 'Cartographer II', 0, '2026-04-19 23:02:20'),
(15, 2, 'Engineer', 0, '2026-04-19 23:02:20'),
(16, 2, 'field staff', 0, '2026-04-19 23:02:20'),
(17, 2, 'unit head', 0, '2026-04-19 23:02:20'),
(18, 2, 'division chief', 0, '2026-04-19 23:02:20'),
(19, 2, 'Administrative Assistant I', 0, '2026-04-19 23:02:20'),
(20, 3, 'Engineer', 0, '2026-04-19 23:02:20'),
(21, 3, 'Engineer V', 0, '2026-04-19 23:02:20'),
(22, 3, 'field staff', 0, '2026-04-19 23:02:20'),
(23, 3, 'unit head', 0, '2026-04-19 23:02:20'),
(24, 3, 'division chief', 0, '2026-04-19 23:02:20'),
(25, 3, 'Administrative Assistant I', 0, '2026-04-19 23:02:20'),
(26, 4, 'Engineer', 0, '2026-04-19 23:02:20'),
(27, 4, 'Engineer V', 0, '2026-04-19 23:02:20'),
(28, 4, 'field staff', 0, '2026-04-19 23:02:20'),
(29, 4, 'unit head', 0, '2026-04-19 23:02:20'),
(30, 4, 'division chief', 0, '2026-04-19 23:02:20'),
(31, 4, 'Administrative Assistant I', 0, '2026-04-19 23:02:20'),
(32, 5, 'regional director', 0, '2026-04-19 23:02:20'),
(33, 5, 'assistant regional director', 0, '2026-04-19 23:02:20'),
(34, 5, 'OIC Regional Director', 0, '2026-04-19 23:02:20'),
(35, 5, 'administrative assistant', 0, '2026-04-19 23:02:20'),
(36, 5, 'Administrative Assistant I', 0, '2026-04-19 23:02:20'),
(37, 5, 'support staff', 0, '2026-04-19 23:02:20');

-- --------------------------------------------------------

--
-- Table structure for table `divisions`
--

CREATE TABLE `divisions` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `divisions`
--

INSERT INTO `divisions` (`id`, `name`, `is_archived`, `created_at`) VALUES
(1, 'Finance & Administrative Management', 0, '2026-04-19 23:02:20'),
(2, 'Geosciences', 0, '2026-04-19 23:02:20'),
(3, 'Mine Management Division', 0, '2026-04-19 23:02:20'),
(4, 'Mine Safety, Environment and Social Development Division', 0, '2026-04-19 23:02:20'),
(5, 'Office of the Regional Director', 0, '2026-04-19 23:02:20'),
(11, 'haha', 0, '2026-04-20 08:32:43');

-- --------------------------------------------------------

--
-- Table structure for table `dtr`
--

CREATE TABLE `dtr` (
  `attendance_id` int(10) UNSIGNED NOT NULL,
  `employee_id` varchar(50) NOT NULL,
  `attendance_date` date NOT NULL,
  `time_in` time DEFAULT NULL,
  `time_out` time DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'Present',
  `remarks` varchar(255) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `employees`
--

CREATE TABLE `employees` (
  `id` int(10) UNSIGNED NOT NULL,
  `employee_id` varchar(50) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `middle_name` varchar(100) DEFAULT NULL,
  `last_name` varchar(100) NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `province` varchar(100) DEFAULT NULL,
  `zip_code` varchar(20) DEFAULT NULL,
  `gender` varchar(30) DEFAULT NULL,
  `email` varchar(150) NOT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `profile_image` varchar(255) DEFAULT NULL,
  `e_signature` longtext DEFAULT NULL,
  `division_id` int(10) UNSIGNED NOT NULL,
  `designation_id` int(10) UNSIGNED NOT NULL,
  `basic_salary` decimal(12,2) DEFAULT NULL,
  `salary_rate` varchar(50) DEFAULT NULL,
  `date_hired` date DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'Active',
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `employment_status` varchar(50) DEFAULT NULL,
  `pwd` tinyint(1) NOT NULL DEFAULT 0,
  `civil_status` varchar(50) DEFAULT NULL,
  `spouse_name` varchar(150) DEFAULT NULL,
  `spouse_occupation` varchar(150) DEFAULT NULL,
  `father_name` varchar(150) DEFAULT NULL,
  `mother_name` varchar(150) DEFAULT NULL,
  `highest_education` varchar(150) DEFAULT NULL,
  `school_name` varchar(180) DEFAULT NULL,
  `education_course` varchar(180) DEFAULT NULL,
  `year_graduated` varchar(20) DEFAULT NULL,
  `emergency_contact_name` varchar(150) DEFAULT NULL,
  `emergency_contact_relationship` varchar(100) DEFAULT NULL,
  `emergency_contact_phone` varchar(30) DEFAULT NULL,
  `emergency_contact_address` varchar(255) DEFAULT NULL,
  `height` decimal(5,2) DEFAULT NULL,
  `weight` decimal(5,2) DEFAULT NULL,
  `blood_type` varchar(20) DEFAULT NULL,
  `emp_gsis_id_no` varchar(50) DEFAULT NULL,
  `emp_pagibig_id_no` varchar(50) DEFAULT NULL,
  `emp_philhealth_id_no` varchar(50) DEFAULT NULL,
  `tin_no` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `employees`
--

INSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `spouse_name`, `spouse_occupation`, `father_name`, `mother_name`, `highest_education`, `school_name`, `education_course`, `year_graduated`, `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `emergency_contact_address`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES
(1, 'EMP2026-01', 'Admin', NULL, 'User', NULL, NULL, NULL, NULL, NULL, NULL, 'admin@hris.local', NULL, NULL, NULL, 1, 1, NULL, NULL, NULL, 'Active', 0, NULL, 0, NULL, NULL, NULL, 'asd', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-20 01:26:54', '2026-04-20 08:41:58'),
(2, 'EMP2026-02', 'sad', 'sd', 's', '2026-04-20', 'Casicallan Sur', 'Gattaran', 'Cagayan', '3508', 'Male', 'baba@gmail.com', '09356484521', NULL, NULL, 1, 4, 10000.00, 'Monthly', '2026-04-20', 'Active', 0, 'Permanent', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-20 01:32:49', '2026-04-20 01:32:49'),
(3, 'EMP2026-03', 'sdasdasd', 'asd', 'asdasd', '2026-04-20', 'Capiddigan', 'Gattaran', 'Cagayan', '2912', 'Male', 'bobo@gmail.com', '09312312312', NULL, 'data:image/png;base64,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', 1, 10, 10000.00, NULL, NULL, 'Active', 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-20 03:35:08', '2026-04-21 01:46:16'),
(4, 'EMP2026-04', 'hahqwhqe', 'qa', 'sdhad', '2026-04-21', 'Barangay II (Pob.)', 'Laur', 'Nueva Ecija', '3129', 'Male', 'hrr@gmail.com', '09356484521', NULL, 'data:image/png;base64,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', 1, 2, 10000.00, 'Monthly', '2026-04-21', 'Active', 0, 'Regular', 1, 'Single', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-21 00:43:28', '2026-04-21 01:32:28'),
(5, 'EMP2026-05', 'Adswqeqw', NULL, 'User', NULL, NULL, NULL, NULL, NULL, NULL, 'rdd@gmail.com', NULL, NULL, 'data:image/png;base64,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', 1, 1, NULL, NULL, NULL, 'Active', 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-21 01:31:05', '2026-04-21 01:31:41');
INSERT INTO `employees` (`id`, `employee_id`, `first_name`, `middle_name`, `last_name`, `date_of_birth`, `address`, `city`, `province`, `zip_code`, `gender`, `email`, `phone`, `profile_image`, `e_signature`, `division_id`, `designation_id`, `basic_salary`, `salary_rate`, `date_hired`, `status`, `is_archived`, `employment_status`, `pwd`, `civil_status`, `spouse_name`, `spouse_occupation`, `father_name`, `mother_name`, `highest_education`, `school_name`, `education_course`, `year_graduated`, `emergency_contact_name`, `emergency_contact_relationship`, `emergency_contact_phone`, `emergency_contact_address`, `height`, `weight`, `blood_type`, `emp_gsis_id_no`, `emp_pagibig_id_no`, `emp_philhealth_id_no`, `tin_no`, `created_at`, `updated_at`) VALUES
(6, 'EMP2026-06', 'asdas', 'dasd', 'as', '2026-04-21', 'Alalay Grande', 'Lupao', 'Nueva Ecija', '9211', 'Male', 'rddd@gmail.com', '09356484522', '/capstone-project/hris/backend/uploads/profile-images/profile-20260421013548-7b90a31f0636.jpg', 'data:image/png;base64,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', 2, 14, 10000.00, 'Monthly', '2026-04-22', 'Active', 0, 'Permanent', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-21 01:35:04', '2026-04-21 01:36:17'),
(7, 'EMP2026-07', 'sadasd', 'asdas', 'dasdasd', '2026-04-21', 'Aring', 'Badoc', 'Ilocos Norte', '2503', 'Male', 'domingo.ancog42@gmail.com', '09356484522', NULL, NULL, 1, 3, 10000.00, 'Monthly', '2026-04-21', 'Active', 0, 'Permanent', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-21 03:48:22', '2026-04-21 03:48:22');

-- --------------------------------------------------------

--
-- Table structure for table `employee_certificates`
--

CREATE TABLE `employee_certificates` (
  `id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `template_id` int(10) UNSIGNED DEFAULT NULL,
  `generated_file_path` varchar(500) NOT NULL,
  `date_awarded` date NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `gsis`
--

CREATE TABLE `gsis` (
  `gsis_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `deduction_month` tinyint(3) UNSIGNED NOT NULL,
  `deduction_year` smallint(5) UNSIGNED NOT NULL,
  `gsis` double NOT NULL DEFAULT 0,
  `lr` double NOT NULL DEFAULT 0,
  `emergency_loan` double NOT NULL DEFAULT 0,
  `policy_loan` double NOT NULL DEFAULT 0,
  `oul_1` double NOT NULL DEFAULT 0,
  `oul_2` double NOT NULL DEFAULT 0,
  `oul_loan_1` double NOT NULL DEFAULT 0,
  `oul_loan_2` double NOT NULL DEFAULT 0,
  `housing_loan` double NOT NULL DEFAULT 0,
  `educational_loan` double NOT NULL DEFAULT 0,
  `compute_loan` double NOT NULL DEFAULT 0,
  `gfal` double NOT NULL DEFAULT 0,
  `mpl` double NOT NULL DEFAULT 0,
  `mpl_lite` double NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `gsis`
--

INSERT INTO `gsis` (`gsis_id`, `employee_id`, `deduction_month`, `deduction_year`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `mpl`, `mpl_lite`, `created_at`, `updated_at`) VALUES
(1, 2, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(2, 1, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(3, 3, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-20 08:55:06', '2026-04-20 08:55:06'),
(4, 4, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(5, 5, 4, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(6, 3, 5, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(7, 2, 5, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(8, 4, 5, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(9, 1, 5, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(10, 5, 5, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(11, 3, 12, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(12, 2, 12, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(13, 4, 12, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(14, 1, 12, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(15, 5, 12, 2026, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `hdmf`
--

CREATE TABLE `hdmf` (
  `hdmf_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `deduction_month` tinyint(3) UNSIGNED NOT NULL,
  `deduction_year` smallint(5) UNSIGNED NOT NULL,
  `hdmf` double NOT NULL DEFAULT 0,
  `mpl` double NOT NULL DEFAULT 0,
  `housing_loan` double NOT NULL DEFAULT 0,
  `mp2` double NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `hdmf`
--

INSERT INTO `hdmf` (`hdmf_id`, `employee_id`, `deduction_month`, `deduction_year`, `hdmf`, `mpl`, `housing_loan`, `mp2`, `created_at`, `updated_at`) VALUES
(1, 2, 4, 2026, 0, 0, 0, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(2, 1, 4, 2026, 0, 0, 0, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(3, 3, 4, 2026, 0, 0, 0, 0, '2026-04-20 08:55:06', '2026-04-20 08:55:06'),
(4, 4, 4, 2026, 0, 0, 0, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(5, 5, 4, 2026, 0, 0, 0, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(6, 3, 5, 2026, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(7, 2, 5, 2026, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(8, 4, 5, 2026, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(9, 1, 5, 2026, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(10, 5, 5, 2026, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(11, 3, 12, 2026, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(12, 2, 12, 2026, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(13, 4, 12, 2026, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(14, 1, 12, 2026, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(15, 5, 12, 2026, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `leave_balance`
--

CREATE TABLE `leave_balance` (
  `id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `leave_type` varchar(100) NOT NULL,
  `total_credits` decimal(6,2) NOT NULL DEFAULT 0.00,
  `used_credits` decimal(6,2) NOT NULL DEFAULT 0.00,
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `leave_balance`
--

INSERT INTO `leave_balance` (`id`, `employee_id`, `leave_type`, `total_credits`, `used_credits`, `is_archived`, `created_at`, `updated_at`) VALUES
(1, 1, 'Vacation Leave', 10.00, 0.00, 0, '2026-04-20 01:26:56', '2026-04-20 01:26:56'),
(2, 1, 'Sick Leave', 10.00, 0.00, 0, '2026-04-20 01:26:56', '2026-04-20 01:26:56'),
(3, 1, 'Special Leave', 10.00, 0.00, 0, '2026-04-20 01:26:56', '2026-04-20 01:26:56'),
(4, 2, 'Vacation Leave', 10.00, 0.00, 0, '2026-04-20 03:04:47', '2026-04-20 03:04:47'),
(5, 2, 'Sick Leave', 10.00, 0.00, 0, '2026-04-20 03:04:47', '2026-04-20 03:04:47'),
(6, 2, 'Special Leave', 10.00, 0.00, 0, '2026-04-20 03:04:47', '2026-04-20 03:04:47'),
(7, 4, 'Vacation Leave', 10.00, 0.00, 0, '2026-04-21 00:49:19', '2026-04-21 00:49:19'),
(8, 4, 'Sick Leave', 10.00, 0.00, 0, '2026-04-21 00:49:19', '2026-04-21 00:49:19'),
(9, 4, 'Special Leave', 10.00, 0.00, 0, '2026-04-21 00:49:19', '2026-04-21 00:49:19'),
(10, 5, 'Vacation Leave', 10.00, 2.00, 0, '2026-04-21 01:32:37', '2026-04-21 01:36:24'),
(11, 5, 'Sick Leave', 10.00, 0.00, 0, '2026-04-21 01:32:37', '2026-04-21 01:32:37'),
(12, 5, 'Special Leave', 10.00, 0.00, 0, '2026-04-21 01:32:37', '2026-04-21 01:32:37'),
(13, 6, 'Vacation Leave', 10.00, 0.00, 0, '2026-04-21 01:38:00', '2026-04-21 01:38:00'),
(14, 6, 'Sick Leave', 10.00, 0.00, 0, '2026-04-21 01:38:00', '2026-04-21 01:38:00'),
(15, 6, 'Special Leave', 10.00, 0.00, 0, '2026-04-21 01:38:00', '2026-04-21 01:38:00'),
(16, 3, 'Vacation Leave', 10.00, 0.00, 0, '2026-04-21 01:46:31', '2026-04-21 01:46:31'),
(17, 3, 'Sick Leave', 10.00, 2.00, 0, '2026-04-21 01:46:31', '2026-04-21 01:47:30'),
(18, 3, 'Special Leave', 10.00, 0.00, 0, '2026-04-21 01:46:31', '2026-04-21 01:46:31');

-- --------------------------------------------------------

--
-- Table structure for table `leave_request`
--

CREATE TABLE `leave_request` (
  `leave_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `reason` varchar(255) DEFAULT NULL,
  `leave_type` varchar(100) NOT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `hr_head_approved_by` int(10) UNSIGNED DEFAULT NULL,
  `hr_head_approved_at` datetime DEFAULT NULL,
  `approved_by` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejected_by` int(10) UNSIGNED DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `approval_pay_type` varchar(20) DEFAULT NULL,
  `approved_days_with_pay` decimal(5,2) DEFAULT NULL,
  `approved_days_without_pay` decimal(5,2) DEFAULT NULL,
  `decision_note` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `leave_request`
--

INSERT INTO `leave_request` (`leave_id`, `employee_id`, `start_date`, `end_date`, `reason`, `leave_type`, `status`, `hr_head_approved_by`, `hr_head_approved_at`, `approved_by`, `approved_at`, `rejected_by`, `rejected_at`, `approval_pay_type`, `approved_days_with_pay`, `approved_days_without_pay`, `decision_note`, `created_at`) VALUES
(1, 1, '2026-04-20', '2026-04-22', NULL, 'Sick', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-20 01:26:54'),
(2, 5, '2026-04-21', '2026-04-22', NULL, 'Vacation', 2, 9, '2026-04-21 03:32:34', 10, '2026-04-21 03:36:24', NULL, NULL, 'With Pay', 2.00, 0.00, NULL, '2026-04-21 01:31:05'),
(3, 6, '2026-04-21', '2026-04-22', NULL, 'Sick', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-21 01:37:55'),
(4, 6, '2026-04-21', '2026-04-22', NULL, 'Vacation', 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-21 01:45:06'),
(5, 3, '2026-04-21', '2026-04-22', NULL, 'Sick', 2, 9, '2026-04-21 03:47:00', 5, '2026-04-21 03:47:30', NULL, NULL, 'With Pay', 2.00, 0.00, NULL, '2026-04-21 01:46:29');

-- --------------------------------------------------------

--
-- Table structure for table `leave_types`
--

CREATE TABLE `leave_types` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(150) NOT NULL,
  `description` varchar(500) DEFAULT NULL,
  `entitlement_rules` text DEFAULT NULL,
  `days_per_year` varchar(50) DEFAULT NULL,
  `with_pay` tinyint(1) DEFAULT NULL,
  `applicable_to` varchar(100) DEFAULT NULL,
  `sort_order` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `leave_types`
--

INSERT INTO `leave_types` (`id`, `name`, `description`, `entitlement_rules`, `days_per_year`, `with_pay`, `applicable_to`, `sort_order`, `is_archived`, `created_at`, `updated_at`) VALUES
(1, 'Vacation', 'Leave for rest, recreation, or personal reasons.', '1.25 days/month earned. Must file in advance. Can be monetized (max 10 days/yr). Unused balance accumulates.', '15/yr', 1, 'All', 1, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(2, 'Mandatory/Forced Leave', 'Leave required after using the maximum number of vacation leave credits, as required by policy.', '5 mandatory days from VL balance annually. Agency-scheduled. Must be availed or it is forfeited.', '5/yr', 1, 'All', 2, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(3, 'Sick', 'Leave for illness, injury, or medical treatment of the employee.', '1.25 days/month earned. Requires medical certificate for 5+ consecutive days. 50% of SL balance monetized upon retirement.', '15/yr', 1, 'All', 3, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(4, 'Maternity', 'Leave granted to a female employee for childbirth and recovery.', '105 days for normal delivery; +15 days for solo parents. 60 days for miscarriage/EUP. RA 11210.', '105', 1, 'Female', 4, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(5, 'Paternity', 'Leave granted to a male employee to support his spouse during childbirth.', '7 days for the first 4 deliveries of legitimate spouse. RA 8187.', '7', 1, 'Male', 5, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(6, 'Special Privilege', 'Leave for personal matters or important family events.', '3 days for personal milestones (birthday, wedding anniversary, graduation). Non-cumulative, non-commutative.', '3/yr', 1, 'All', 6, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(7, 'Solo Parent', 'Leave granted to employees who are certified solo parents.', '7 days per year. Must present Solo Parent ID. RA 8972.', '7/yr', 1, 'Solo parent', 7, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(8, 'Study', 'Leave granted for examination or completion of studies.', 'Max 6 months with pay for bar/board exam review. Must have 2-yr service. Requires agency approval and return-of-service.', 'Up to 6mo', 1, 'All', 8, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(9, '10-Day VAWC', 'Leave granted to victims of violence against women and their children.', '10 days for victims of violence against women and children. RA 9262. Requires Barangay Protection Order or police report.', '10/yr', 1, 'Female', 9, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(10, 'Rehabilitation Privilege', 'Leave for medical rehabilitation or therapy.', '6 months for injuries/illness in line of duty. Requires medical certificate. Charged against SL then VL if insufficient.', 'Up to 6mo', 1, 'All', 10, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(11, 'Special Leave Benefits for Women', 'Leave granted to women who undergo surgery due to gynecological disorders.', 'Up to 2 months with full pay for surgery caused by gynecological disorders. RA 9710.', 'Up to 60', 1, 'Female', 11, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(12, 'Special Emergency(Calamity)', 'Leave granted during natural disasters or calamities.', 'Up to 5 days for natural/man-made calamities affecting employee or immediate family. Charged against VL. CSC MC No. 2, s. 2012.', '5 max', 1, 'All', 12, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(13, 'Adoption', 'Leave granted to employees who legally adopt a child below seven years old.', 'Female: 105 days. Male: 7 days. For adopting a child below 7 years old. RA 8552 - Domestic Adoption Act.', '105/7', 1, 'All adopters', 13, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(14, 'Others', 'Other leave type subject to internal policy review.', NULL, NULL, NULL, NULL, 14, 0, '2026-04-19 23:02:20', '2026-04-19 23:02:20');

-- --------------------------------------------------------

--
-- Table structure for table `loans`
--

CREATE TABLE `loans` (
  `id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `loan_type` varchar(150) NOT NULL,
  `category` varchar(50) NOT NULL,
  `principal` double NOT NULL DEFAULT 0,
  `interest_rate` double NOT NULL DEFAULT 0,
  `total_amount` double NOT NULL DEFAULT 0,
  `monthly_deduction` double NOT NULL DEFAULT 0,
  `remaining_balance` double NOT NULL DEFAULT 0,
  `number_of_months` int(10) UNSIGNED NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `remarks` varchar(500) DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'Active',
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `loan_payments`
--

CREATE TABLE `loan_payments` (
  `id` int(10) UNSIGNED NOT NULL,
  `loan_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `payroll_id` int(10) UNSIGNED DEFAULT NULL,
  `payroll_month` tinyint(3) UNSIGNED NOT NULL,
  `payroll_year` smallint(5) UNSIGNED NOT NULL,
  `category` varchar(50) NOT NULL,
  `payroll_key` varchar(50) NOT NULL,
  `deduction_amount` double NOT NULL DEFAULT 0,
  `balance_before` double NOT NULL DEFAULT 0,
  `balance_after` double NOT NULL DEFAULT 0,
  `status_after` varchar(50) NOT NULL DEFAULT 'Active',
  `applied_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `opcr_items`
--

CREATE TABLE `opcr_items` (
  `id` int(10) UNSIGNED NOT NULL,
  `opcr_record_id` int(10) UNSIGNED NOT NULL,
  `sort_order` int(10) UNSIGNED NOT NULL DEFAULT 1,
  `program_title` varchar(255) NOT NULL,
  `success_indicator` text NOT NULL,
  `target_label` varchar(255) NOT NULL,
  `allotted_budget` decimal(12,2) DEFAULT NULL,
  `actual_accomplishment` text NOT NULL,
  `accountable_person` varchar(255) NOT NULL,
  `q1` decimal(5,2) NOT NULL DEFAULT 0.00,
  `q2` decimal(5,2) NOT NULL DEFAULT 0.00,
  `q3` decimal(5,2) NOT NULL DEFAULT 0.00,
  `q4` decimal(5,2) NOT NULL DEFAULT 0.00,
  `remarks` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `opcr_items`
--

INSERT INTO `opcr_items` (`id`, `opcr_record_id`, `sort_order`, `program_title`, `success_indicator`, `target_label`, `allotted_budget`, `actual_accomplishment`, `accountable_person`, `q1`, `q2`, `q3`, `q4`, `remarks`, `created_at`, `updated_at`) VALUES
(1, 2, 1, 's', 's', 's', 2.00, 's', 'Finance & Administrative Management', 1.00, 1.00, 1.00, 1.00, NULL, '2026-04-20 00:17:08', '2026-04-20 00:17:08'),
(2, 2, 2, 'asdasdqqweqwe', 'ashdkjhqwjkhejkqhkjwehkjqhwejkhkjhaskjdhkjqhwkjehkjqhwkjehqwkjhekjqwhkjehqwkjhejkqwhkejhqwkjehkjqwhjekhqwkjhejkwqhjkehqwkjhejkqwhejkhqwjkhekjqwhejkhqwjkehqwjkhekqhwekhqwkjehjkqhwejkhqwjkehjkqwhekjhqwkjehkqjhwekj', 'asdqweasdhaskjhdkqwkehh', 2.00, 'asdghqwjkeghqwgehjqwgejhgqwhjgehjqwgehjgqjhweghjqgwjhegqjhwgehjqgwjhegqhjgwehjqgwhejgqhjwgehjqgwehjgqjhwegqhjwgehjqgwehjgqwhjegqhjwgehjwqgehjqwgewgeqhjwewqghjeqwghjeqwghjeqwghjeqwjghqewgqehwjqwegjhqwegjhqewghj', 'Finance & Administrative Management', 1.00, 1.00, 1.00, 1.00, NULL, '2026-04-20 00:22:22', '2026-04-20 00:22:22'),
(3, 3, 1, 'bobo', 'asdasd', 'asd', 2.00, 'asdasd', 'Finance & Administrative Management', 1.00, 1.00, 2.00, 1.00, NULL, '2026-04-20 01:41:31', '2026-04-20 01:41:31');

-- --------------------------------------------------------

--
-- Table structure for table `opcr_records`
--

CREATE TABLE `opcr_records` (
  `id` int(10) UNSIGNED NOT NULL,
  `owner_user_id` int(10) UNSIGNED NOT NULL,
  `owner_employee_id` int(10) UNSIGNED DEFAULT NULL,
  `office_name` varchar(255) NOT NULL,
  `fiscal_year` smallint(5) UNSIGNED NOT NULL,
  `period_label` varchar(150) NOT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'draft',
  `prepared_by_name` varchar(150) DEFAULT NULL,
  `prepared_by_title` varchar(150) DEFAULT NULL,
  `reviewed_by_name` varchar(150) DEFAULT NULL,
  `reviewed_by_title` varchar(150) DEFAULT NULL,
  `approved_by_name` varchar(150) DEFAULT NULL,
  `approved_by_title` varchar(150) DEFAULT NULL,
  `submitted_at` datetime DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `opcr_records`
--

INSERT INTO `opcr_records` (`id`, `owner_user_id`, `owner_employee_id`, `office_name`, `fiscal_year`, `period_label`, `status`, `prepared_by_name`, `prepared_by_title`, `reviewed_by_name`, `reviewed_by_title`, `approved_by_name`, `approved_by_title`, `submitted_at`, `reviewed_at`, `approved_at`, `created_at`, `updated_at`) VALUES
(1, 1, NULL, 'Finance & Administrative Management', 2026, 'Annual', 'draft', 'admin', 'Admin', 'dodong', NULL, NULL, 'bonus', NULL, NULL, NULL, '2026-04-19 23:46:53', '2026-04-19 23:46:53'),
(2, 3, NULL, 's', 2026, 'Annual', 'approved', 'adsqweqwe', 'HR Head', 's', 's', 's', 's', '2026-04-20 03:18:25', '2026-04-20 03:18:31', '2026-04-20 03:18:31', '2026-04-20 00:08:20', '2026-04-20 01:18:31'),
(3, 1, 1, 'Finance & Administrative Management', 2026, 'Annual', 'draft', 'Admin User', 'accountant', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-04-20 01:41:03', '2026-04-20 01:41:03');

-- --------------------------------------------------------

--
-- Table structure for table `other_deduction`
--

CREATE TABLE `other_deduction` (
  `other_deduction_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `deduction_month` tinyint(3) UNSIGNED NOT NULL,
  `deduction_year` smallint(5) UNSIGNED NOT NULL,
  `lbp_salary_loan` double NOT NULL DEFAULT 0,
  `cola_disallowance` double NOT NULL DEFAULT 0,
  `praise_disallowance` double NOT NULL DEFAULT 0,
  `enp_mowel` double NOT NULL DEFAULT 0,
  `ucpb_salary_loan` double NOT NULL DEFAULT 0,
  `mgbea_10` double NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `other_deduction`
--

INSERT INTO `other_deduction` (`other_deduction_id`, `employee_id`, `deduction_month`, `deduction_year`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `created_at`, `updated_at`) VALUES
(1, 2, 4, 2026, 0, 0, 0, 0, 0, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(2, 1, 4, 2026, 0, 0, 0, 0, 0, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(3, 3, 4, 2026, 0, 0, 0, 0, 0, 0, '2026-04-20 08:55:06', '2026-04-20 08:55:06'),
(4, 4, 4, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(5, 5, 4, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(6, 3, 5, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(7, 2, 5, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(8, 4, 5, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(9, 1, 5, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(10, 5, 5, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(11, 3, 12, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(12, 2, 12, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(13, 4, 12, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(14, 1, 12, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(15, 5, 12, 2026, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_codes`
--

CREATE TABLE `password_reset_codes` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `code_hash` varchar(255) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `pass_slips`
--

CREATE TABLE `pass_slips` (
  `ps_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `pass_date` date NOT NULL,
  `departure_time` time NOT NULL,
  `time_returned` time NOT NULL,
  `destination` varchar(255) NOT NULL,
  `purpose` text DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `approved_by` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejected_by` int(10) UNSIGNED DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `pass_slips`
--

INSERT INTO `pass_slips` (`ps_id`, `employee_id`, `pass_date`, `departure_time`, `time_returned`, `destination`, `purpose`, `status`, `approved_by`, `approved_at`, `rejected_by`, `rejected_at`, `created_at`) VALUES
(1, 3, '2026-04-21', '10:47:00', '12:45:00', 'asdasd', 'sadasd', 2, 5, '2026-04-21 03:30:22', NULL, NULL, '2026-04-21 00:46:03');

-- --------------------------------------------------------

--
-- Table structure for table `payroll`
--

CREATE TABLE `payroll` (
  `payroll_id` int(10) UNSIGNED NOT NULL,
  `payroll_month` tinyint(3) UNSIGNED NOT NULL,
  `payroll_year` smallint(5) UNSIGNED NOT NULL,
  `division_id` int(10) UNSIGNED DEFAULT NULL,
  `period_start` date NOT NULL,
  `period_end` date NOT NULL,
  `generated_by_actor_id` int(10) UNSIGNED DEFAULT NULL,
  `generated_by_actor_name` varchar(150) DEFAULT NULL,
  `generated_by_actor_role` varchar(100) DEFAULT NULL,
  `generated_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payroll`
--

INSERT INTO `payroll` (`payroll_id`, `payroll_month`, `payroll_year`, `division_id`, `period_start`, `period_end`, `generated_by_actor_id`, `generated_by_actor_name`, `generated_by_actor_role`, `generated_at`, `created_at`, `updated_at`) VALUES
(1, 4, 2026, 1, '2026-04-01', '2026-04-30', 1, 'admin', 'Admin', '2026-04-21 03:27:52', '2026-04-20 01:34:53', '2026-04-21 03:27:52'),
(8, 5, 2026, 1, '2026-05-01', '2026-05-31', 1, 'admin', 'Admin', '2026-04-21 03:29:00', '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(9, 12, 2026, 1, '2026-12-01', '2026-12-31', 1, 'admin', 'Admin', '2026-04-21 03:29:51', '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `payroll_deduction`
--

CREATE TABLE `payroll_deduction` (
  `payroll_deduction_id` int(10) UNSIGNED NOT NULL,
  `payroll_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `gsis_id` int(10) UNSIGNED DEFAULT NULL,
  `phic_id` int(10) UNSIGNED DEFAULT NULL,
  `hdmf_id` int(10) UNSIGNED DEFAULT NULL,
  `other_deduction_id` int(10) UNSIGNED DEFAULT NULL,
  `tax_id` int(10) UNSIGNED DEFAULT NULL,
  `basic_salary` double NOT NULL DEFAULT 0,
  `pera` double NOT NULL DEFAULT 0,
  `gsis` double NOT NULL DEFAULT 0,
  `lr` double NOT NULL DEFAULT 0,
  `emergency_loan` double NOT NULL DEFAULT 0,
  `policy_loan` double NOT NULL DEFAULT 0,
  `oul_1` double NOT NULL DEFAULT 0,
  `oul_2` double NOT NULL DEFAULT 0,
  `oul_loan_1` double NOT NULL DEFAULT 0,
  `oul_loan_2` double NOT NULL DEFAULT 0,
  `gsis_housing_loan` double NOT NULL DEFAULT 0,
  `educational_loan` double NOT NULL DEFAULT 0,
  `compute_loan` double NOT NULL DEFAULT 0,
  `gfal` double NOT NULL DEFAULT 0,
  `gsis_mpl` double NOT NULL DEFAULT 0,
  `phic_premium` double NOT NULL DEFAULT 0,
  `hdmf` double NOT NULL DEFAULT 0,
  `hdmf_mpl` double NOT NULL DEFAULT 0,
  `housing_loan` double NOT NULL DEFAULT 0,
  `mp2` double NOT NULL DEFAULT 0,
  `lbp_salary_loan` double NOT NULL DEFAULT 0,
  `cola_disallowance` double NOT NULL DEFAULT 0,
  `praise_disallowance` double NOT NULL DEFAULT 0,
  `enp_mowel` double NOT NULL DEFAULT 0,
  `ucpb_salary_loan` double NOT NULL DEFAULT 0,
  `mgbea_10` double NOT NULL DEFAULT 0,
  `wtax` double NOT NULL DEFAULT 0,
  `total_compensation` double NOT NULL DEFAULT 0,
  `total_deductions` double NOT NULL DEFAULT 0,
  `net_pay` double NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payroll_deduction`
--

INSERT INTO `payroll_deduction` (`payroll_deduction_id`, `payroll_id`, `employee_id`, `gsis_id`, `phic_id`, `hdmf_id`, `other_deduction_id`, `tax_id`, `basic_salary`, `pera`, `gsis`, `lr`, `emergency_loan`, `policy_loan`, `oul_1`, `oul_2`, `oul_loan_1`, `oul_loan_2`, `gsis_housing_loan`, `educational_loan`, `compute_loan`, `gfal`, `gsis_mpl`, `phic_premium`, `hdmf`, `hdmf_mpl`, `housing_loan`, `mp2`, `lbp_salary_loan`, `cola_disallowance`, `praise_disallowance`, `enp_mowel`, `ucpb_salary_loan`, `mgbea_10`, `wtax`, `total_compensation`, `total_deductions`, `net_pay`, `created_at`, `updated_at`) VALUES
(22, 1, 3, 3, 3, 3, 3, 3, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:27:52', '2026-04-21 03:27:52'),
(23, 1, 2, 1, 1, 1, 1, 1, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:27:52', '2026-04-21 03:27:52'),
(24, 1, 4, 4, 4, 4, 4, 4, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:27:52', '2026-04-21 03:27:52'),
(25, 1, 1, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:27:52', '2026-04-21 03:27:52'),
(26, 1, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:27:52', '2026-04-21 03:27:52'),
(27, 8, 3, 6, 6, 6, 6, 6, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(28, 8, 2, 7, 7, 7, 7, 7, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(29, 8, 4, 8, 8, 8, 8, 8, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(30, 8, 1, 9, 9, 9, 9, 9, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(31, 8, 5, 10, 10, 10, 10, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(32, 9, 3, 11, 11, 11, 11, 11, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(33, 9, 2, 12, 12, 12, 12, 12, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(34, 9, 4, 13, 13, 13, 13, 13, 10000, 2000, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12000, 0, 12000, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(35, 9, 1, 14, 14, 14, 14, 14, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(36, 9, 5, 15, 15, 15, 15, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `phic`
--

CREATE TABLE `phic` (
  `phic_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `deduction_month` tinyint(3) UNSIGNED NOT NULL,
  `deduction_year` smallint(5) UNSIGNED NOT NULL,
  `premium` double NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `phic`
--

INSERT INTO `phic` (`phic_id`, `employee_id`, `deduction_month`, `deduction_year`, `premium`, `created_at`, `updated_at`) VALUES
(1, 2, 4, 2026, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(2, 1, 4, 2026, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(3, 3, 4, 2026, 0, '2026-04-20 08:55:06', '2026-04-20 08:55:06'),
(4, 4, 4, 2026, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(5, 5, 4, 2026, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(6, 3, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(7, 2, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(8, 4, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(9, 1, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(10, 5, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(11, 3, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(12, 2, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(13, 4, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(14, 1, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(15, 5, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `rewards`
--

CREATE TABLE `rewards` (
  `id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `reward_title` varchar(180) NOT NULL,
  `category` varchar(120) NOT NULL,
  `description` text DEFAULT NULL,
  `reward_type` varchar(50) NOT NULL DEFAULT 'Certificate',
  `award_date` date DEFAULT NULL,
  `certificate_id` int(10) UNSIGNED DEFAULT NULL,
  `status` varchar(50) NOT NULL DEFAULT 'draft',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(100) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `created_at`) VALUES
(1, 'Admin', '2026-04-19 23:02:20'),
(2, 'HR Head', '2026-04-19 23:02:20'),
(3, 'HR Staff', '2026-04-19 23:02:20'),
(4, 'Employee', '2026-04-19 23:02:20'),
(5, 'Chief', '2026-04-19 23:02:20'),
(6, 'Regional Director', '2026-04-19 23:02:20');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` int(10) UNSIGNED NOT NULL,
  `role_id` int(10) UNSIGNED NOT NULL,
  `module_key` varchar(100) NOT NULL,
  `module_name` varchar(150) NOT NULL,
  `category` varchar(50) NOT NULL DEFAULT 'General',
  `is_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `actions` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`actions`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `role_permissions`
--

INSERT INTO `role_permissions` (`id`, `role_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES
(1, 1, 'Dashboard', 'Dashboard Access', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:55'),
(2, 5, 'Dashboard', 'Dashboard Access', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(3, 4, 'Dashboard', 'Dashboard Access', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(4, 2, 'Dashboard', 'Dashboard Access', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(5, 3, 'Dashboard', 'Dashboard Access', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(6, 6, 'Dashboard', 'Dashboard Access', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(7, 1, 'User Management', 'User Management', 'Core Access', 1, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(8, 5, 'User Management', 'User Management', 'Core Access', 0, '[\"view\", \"create\", \"edit\", \"delete\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(9, 4, 'User Management', 'User Management', 'Core Access', 0, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(10, 2, 'User Management', 'User Management', 'Core Access', 1, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(11, 3, 'User Management', 'User Management', 'Core Access', 0, '[\"view\", \"create\", \"edit\", \"delete\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(12, 6, 'User Management', 'User Management', 'Core Access', 1, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(13, 1, 'Permissions', 'Permissions', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(14, 5, 'Permissions', 'Permissions', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(15, 4, 'Permissions', 'Permissions', 'Core Access', 0, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(16, 2, 'Permissions', 'Permissions', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(17, 3, 'Permissions', 'Permissions', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(18, 6, 'Permissions', 'Permissions', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(19, 1, 'Settings', 'Settings', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(20, 5, 'Settings', 'Settings', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(21, 4, 'Settings', 'Settings', 'Core Access', 0, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(22, 2, 'Settings', 'Settings', 'Core Access', 0, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(23, 3, 'Settings', 'Settings', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(24, 6, 'Settings', 'Settings', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(25, 1, 'Employee Management', 'Employee Management', 'Employee Management', 1, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(26, 5, 'Employee Management', 'Employee Management', 'Employee Management', 1, '[\"view\", \"create\", \"edit\", \"delete\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(27, 4, 'Employee Management', 'Employee Management', 'Employee Management', 0, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(28, 2, 'Employee Management', 'Employee Management', 'Employee Management', 1, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(29, 3, 'Employee Management', 'Employee Management', 'Employee Management', 1, '[\"view\", \"create\", \"edit\", \"delete\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(30, 6, 'Employee Management', 'Employee Management', 'Employee Management', 1, '[\"view\",\"create\",\"edit\",\"delete\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(31, 1, 'DTR', 'Daily Time Record', 'Time & Attendance', 1, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(32, 5, 'DTR', 'Daily Time Record', 'Time & Attendance', 0, '[\"view\", \"create\", \"edit\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(33, 4, 'DTR', 'Daily Time Record', 'Time & Attendance', 0, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(34, 2, 'DTR', 'Daily Time Record', 'Time & Attendance', 1, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(35, 3, 'DTR', 'Daily Time Record', 'Time & Attendance', 1, '[\"view\", \"create\", \"edit\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(36, 6, 'DTR', 'Daily Time Record', 'Time & Attendance', 0, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(37, 1, 'My DTR', 'My DTR', 'Time & Attendance', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(38, 5, 'My DTR', 'My DTR', 'Time & Attendance', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(39, 4, 'My DTR', 'My DTR', 'Time & Attendance', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(40, 2, 'My DTR', 'My DTR', 'Time & Attendance', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(41, 3, 'My DTR', 'My DTR', 'Time & Attendance', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(42, 6, 'My DTR', 'My DTR', 'Time & Attendance', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(43, 1, 'Leave Management', 'Leave Management', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(44, 5, 'Leave Management', 'Leave Management', 'Leave Management', 0, '[\"view\", \"create\", \"approve\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(45, 4, 'Leave Management', 'Leave Management', 'Leave & Benefits', 0, '[\"view\",\"create\",\"approve\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(46, 2, 'Leave Management', 'Leave Management', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(47, 3, 'Leave Management', 'Leave Management', 'Leave Management', 1, '[\"view\", \"create\", \"approve\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(48, 6, 'Leave Management', 'Leave Management', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(49, 1, 'My Leave', 'My Leave Requests', 'Leave & Benefits', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(50, 5, 'My Leave', 'My Leave Requests', 'Leave Management', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(51, 4, 'My Leave', 'My Leave Requests', 'Leave & Benefits', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(52, 2, 'My Leave', 'My Leave Requests', 'Leave & Benefits', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(53, 3, 'My Leave', 'My Leave Requests', 'Leave Management', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(54, 6, 'My Leave', 'My Leave Requests', 'Leave & Benefits', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(55, 1, 'Attendance', 'Attendance Records', 'Time & Attendance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(56, 5, 'Attendance', 'Attendance Records', 'Time & Attendance', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(57, 4, 'Attendance', 'Attendance Records', 'Time & Attendance', 0, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(58, 2, 'Attendance', 'Attendance Records', 'Time & Attendance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(59, 3, 'Attendance', 'Attendance Records', 'Time & Attendance', 1, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(60, 6, 'Attendance', 'Attendance Records', 'Time & Attendance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(61, 1, 'Payroll', 'Payroll Management', 'Payroll & Finance', 1, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(62, 5, 'Payroll', 'Payroll Management', 'Payroll', 0, '[\"view\", \"create\", \"edit\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(63, 4, 'Payroll', 'Payroll Management', 'Payroll & Finance', 0, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(64, 2, 'Payroll', 'Payroll Management', 'Payroll & Finance', 1, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(65, 3, 'Payroll', 'Payroll Management', 'Payroll', 0, '[\"view\", \"create\", \"edit\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(66, 6, 'Payroll', 'Payroll Management', 'Payroll & Finance', 1, '[\"view\",\"create\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(67, 1, 'My Payslip', 'My Payslip', 'Payroll & Finance', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(68, 5, 'My Payslip', 'My Payslip', 'Payroll', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(69, 4, 'My Payslip', 'My Payslip', 'Payroll & Finance', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(70, 2, 'My Payslip', 'My Payslip', 'Payroll & Finance', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(71, 3, 'My Payslip', 'My Payslip', 'Payroll', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(72, 6, 'My Payslip', 'My Payslip', 'Payroll & Finance', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(73, 1, 'Reports', 'Reports & Analytics', 'Reports & Recognition', 1, '[\"view\",\"generate\",\"export\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(74, 5, 'Reports', 'Reports & Analytics', 'Reports', 0, '[\"view\", \"generate\", \"export\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(75, 4, 'Reports', 'Reports & Analytics', 'Reports & Recognition', 0, '[\"view\",\"generate\",\"export\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(76, 2, 'Reports', 'Reports & Analytics', 'Reports & Recognition', 1, '[\"view\",\"generate\",\"export\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(77, 3, 'Reports', 'Reports & Analytics', 'Reports', 0, '[\"view\", \"generate\", \"export\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(78, 6, 'Reports', 'Reports & Analytics', 'Reports & Recognition', 1, '[\"view\",\"generate\",\"export\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(79, 1, 'Approval', 'Approval Center', 'Workflow', 1, '[\"view\", \"approve\", \"reject\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(80, 5, 'Approval', 'Approval Center', 'Workflow', 1, '[\"view\", \"approve\", \"reject\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(81, 4, 'Approval', 'Approval Center', 'Workflow', 0, '[\"view\", \"approve\", \"reject\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(82, 2, 'Approval', 'Approval Center', 'Workflow', 1, '[\"view\", \"approve\", \"reject\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(83, 3, 'Approval', 'Approval Center', 'Workflow', 0, '[\"view\", \"approve\", \"reject\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(84, 6, 'Approval', 'Approval Center', 'Workflow', 1, '[\"view\", \"approve\", \"reject\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(85, 1, 'Loan', 'Loan Management', 'Payroll & Finance', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(86, 5, 'Loan', 'Loan Management', 'Loans', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(87, 4, 'Loan', 'Loan Management', 'Payroll & Finance', 0, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(88, 2, 'Loan', 'Loan Management', 'Payroll & Finance', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(89, 3, 'Loan', 'Loan Management', 'Loans', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(90, 6, 'Loan', 'Loan Management', 'Payroll & Finance', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(91, 1, 'My Loan', 'My Loan Requests', 'Loans', 1, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(92, 5, 'My Loan', 'My Loan Requests', 'Loans', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(93, 4, 'My Loan', 'My Loan Requests', 'Loans', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(94, 2, 'My Loan', 'My Loan Requests', 'Loans', 1, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(95, 3, 'My Loan', 'My Loan Requests', 'Loans', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(96, 6, 'My Loan', 'My Loan Requests', 'Loans', 0, '[\"view\", \"create\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(97, 1, 'Profile', 'My Profile', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(98, 5, 'Profile', 'My Profile', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(99, 4, 'Profile', 'My Profile', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(100, 2, 'Profile', 'My Profile', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(101, 3, 'Profile', 'My Profile', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(102, 6, 'Profile', 'My Profile', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(103, 1, 'Service Record', 'Service Record', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(104, 5, 'Service Record', 'Service Record', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(105, 4, 'Service Record', 'Service Record', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(106, 2, 'Service Record', 'Service Record', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(107, 3, 'Service Record', 'Service Record', 'Core Access', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(108, 6, 'Service Record', 'Service Record', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(109, 1, 'Audit Logs', 'Audit Logs', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(110, 5, 'Audit Logs', 'Audit Logs', 'System', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(111, 4, 'Audit Logs', 'Audit Logs', 'Core Access', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(112, 2, 'Audit Logs', 'Audit Logs', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(113, 3, 'Audit Logs', 'Audit Logs', 'System', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(114, 6, 'Audit Logs', 'Audit Logs', 'Core Access', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(115, 1, 'Leave Balance', 'Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(116, 5, 'Leave Balance', 'Leave Balance', 'Leave Management', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(117, 4, 'Leave Balance', 'Leave Balance', 'Leave & Benefits', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(118, 2, 'Leave Balance', 'Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(119, 3, 'Leave Balance', 'Leave Balance', 'Leave Management', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(120, 6, 'Leave Balance', 'Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(121, 1, 'My Leave Balance', 'My Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(122, 5, 'My Leave Balance', 'My Leave Balance', 'Leave Management', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(123, 4, 'My Leave Balance', 'My Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 03:12:21'),
(124, 2, 'My Leave Balance', 'My Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(125, 3, 'My Leave Balance', 'My Leave Balance', 'Leave Management', 0, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(126, 6, 'My Leave Balance', 'My Leave Balance', 'Leave & Benefits', 1, '[\"view\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(127, 1, 'Request', 'Request Management', 'Workflow', 1, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(128, 5, 'Request', 'Request Management', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(129, 4, 'Request', 'Request Management', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(130, 2, 'Request', 'Request Management', 'Workflow', 1, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(131, 3, 'Request', 'Request Management', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(132, 6, 'Request', 'Request Management', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(133, 1, 'Travel Orders', 'Travel Orders', 'Workflow', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(134, 5, 'Travel Orders', 'Travel Orders', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(135, 4, 'Travel Orders', 'Travel Orders', 'Workflow', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(136, 2, 'Travel Orders', 'Travel Orders', 'Workflow', 1, '[\"view\",\"create\",\"approve\",\"reject\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(137, 3, 'Travel Orders', 'Travel Orders', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(138, 6, 'Travel Orders', 'Travel Orders', 'Workflow', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(139, 1, 'Compensatory Off', 'Compensatory Off', 'Workflow', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(140, 5, 'Compensatory Off', 'Compensatory Off', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(141, 4, 'Compensatory Off', 'Compensatory Off', 'Workflow', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(142, 2, 'Compensatory Off', 'Compensatory Off', 'Workflow', 1, '[\"view\",\"create\",\"approve\",\"reject\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(143, 3, 'Compensatory Off', 'Compensatory Off', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(144, 6, 'Compensatory Off', 'Compensatory Off', 'Workflow', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(145, 1, 'Pass Slips', 'Pass Slips', 'Workflow', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(146, 5, 'Pass Slips', 'Pass Slips', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(147, 4, 'Pass Slips', 'Pass Slips', 'Workflow', 1, '[\"view\",\"create\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(148, 2, 'Pass Slips', 'Pass Slips', 'Workflow', 1, '[\"view\",\"create\",\"approve\",\"reject\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(149, 3, 'Pass Slips', 'Pass Slips', 'Workflow', 0, '[\"view\", \"create\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(150, 6, 'Pass Slips', 'Pass Slips', 'Workflow', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(151, 1, 'IPCR', 'IPCR', 'Performance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(152, 5, 'IPCR', 'IPCR', 'Performance', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(153, 4, 'IPCR', 'IPCR', 'Performance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(154, 2, 'IPCR', 'IPCR', 'Performance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(155, 3, 'IPCR', 'IPCR', 'Performance', 0, '[\"view\", \"edit\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(156, 6, 'IPCR', 'IPCR', 'Performance', 1, '[\"view\",\"edit\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(157, 1, 'OPCR', 'OPCR', 'Performance', 1, '[\"view\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 04:53:44'),
(158, 5, 'OPCR', 'OPCR', 'Performance', 0, '[\"view\", \"edit\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(159, 4, 'OPCR', 'OPCR', 'Performance', 0, '[\"view\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-20 05:03:22'),
(160, 2, 'OPCR', 'OPCR', 'Performance', 1, '[\"view\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 00:41:03'),
(161, 3, 'OPCR', 'OPCR', 'Performance', 0, '[\"view\", \"edit\", \"approve\"]', '2026-04-19 23:02:20', '2026-04-19 23:02:20'),
(162, 6, 'OPCR', 'OPCR', 'Performance', 1, '[\"view\",\"edit\",\"approve\"]', '2026-04-19 23:02:20', '2026-04-21 01:29:21'),
(263, 6, 'Calendar', 'Calendar', 'Core Access', 1, '[\"view\"]', '2026-04-20 02:53:32', '2026-04-20 02:53:32'),
(272, 6, 'Leave Monetization', 'Leave Monetization', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-20 02:53:32', '2026-04-20 02:53:32'),
(282, 6, 'Rewards and Recognition', 'Rewards and Recognition', 'Reports & Recognition', 1, '[\"view\",\"create\",\"edit\"]', '2026-04-20 02:53:32', '2026-04-20 02:53:32'),
(291, 1, 'Calendar', 'Calendar', 'Core Access', 1, '[\"view\"]', '2026-04-20 04:53:44', '2026-04-20 04:53:44'),
(300, 1, 'Leave Monetization', 'Leave Monetization', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-20 04:53:44', '2026-04-20 04:53:44'),
(310, 1, 'Rewards and Recognition', 'Rewards and Recognition', 'Reports & Recognition', 1, '[\"view\",\"create\",\"edit\"]', '2026-04-20 04:53:44', '2026-04-20 04:53:44'),
(345, 4, 'Calendar', 'Calendar', 'Core Access', 1, '[\"view\"]', '2026-04-20 05:03:22', '2026-04-20 05:03:22'),
(354, 4, 'Leave Monetization', 'Leave Monetization', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-20 05:03:22', '2026-04-20 05:03:22'),
(364, 4, 'Rewards and Recognition', 'Rewards and Recognition', 'Reports & Recognition', 1, '[\"view\",\"create\",\"edit\"]', '2026-04-20 05:03:22', '2026-04-20 05:03:22'),
(372, 2, 'Calendar', 'Calendar', 'Core Access', 1, '[\"view\"]', '2026-04-21 00:41:03', '2026-04-21 00:41:03'),
(381, 2, 'Leave Monetization', 'Leave Monetization', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-21 00:41:03', '2026-04-21 00:41:03'),
(391, 2, 'Rewards and Recognition', 'Rewards and Recognition', 'Reports & Recognition', 1, '[\"view\",\"create\",\"edit\"]', '2026-04-21 00:41:03', '2026-04-21 00:41:03');

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `setting_key` varchar(100) NOT NULL,
  `setting_value` text NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `settings`
--

INSERT INTO `settings` (`setting_key`, `setting_value`, `updated_at`) VALUES
('backup_auto_enabled', '1', '2026-04-21 00:19:30'),
('backup_frequency', 'daily', '2026-04-21 00:19:30'),
('backup_retention_count', '30', '2026-04-19 23:02:28'),
('backup_schedule_time', '08:20', '2026-04-21 00:19:30'),
('backup_scope_tables', 'all', '2026-04-20 02:24:53'),
('compensatory_limit', '0', '2026-04-19 23:02:28'),
('leave_request_limit', '0', '2026-04-19 23:02:28'),
('lockout_duration_minutes', '15', '2026-04-19 23:02:20'),
('math_captcha_enabled', '0', '2026-04-20 06:52:38'),
('max_login_attempts', '5', '2026-04-19 23:02:20'),
('password_expiry_days', '90', '2026-04-19 23:02:20'),
('password_max_length', '64', '2026-04-19 23:02:20'),
('password_min_category_count', '3', '2026-04-19 23:02:20'),
('password_min_length', '8', '2026-04-19 23:02:20'),
('password_reset_expiry_minutes', '15', '2026-04-19 23:02:20'),
('pass_slip_limit', '0', '2026-04-19 23:02:28'),
('security_runtime_state', '{\"4\":{\"failed_attempts\":4,\"locked_until\":null,\"last_failed_at\":\"2026-04-21 01:34:17\"}}', '2026-04-21 01:47:20'),
('session_timeout_minutes', '30', '2026-04-19 23:02:20'),
('travel_order_limit', '0', '2026-04-19 23:02:28');

-- --------------------------------------------------------

--
-- Table structure for table `status`
--

CREATE TABLE `status` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(50) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `status`
--

INSERT INTO `status` (`id`, `name`, `created_at`) VALUES
(1, 'Pending', '2026-04-19 23:02:20'),
(2, 'Active', '2026-04-19 23:02:20'),
(3, 'Inactive', '2026-04-19 23:02:20');

-- --------------------------------------------------------

--
-- Table structure for table `tax`
--

CREATE TABLE `tax` (
  `tax_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `deduction_month` tinyint(3) UNSIGNED NOT NULL,
  `deduction_year` smallint(5) UNSIGNED NOT NULL,
  `wtax` double NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `tax`
--

INSERT INTO `tax` (`tax_id`, `employee_id`, `deduction_month`, `deduction_year`, `wtax`, `created_at`, `updated_at`) VALUES
(1, 2, 4, 2026, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(2, 1, 4, 2026, 0, '2026-04-20 01:34:53', '2026-04-20 01:34:53'),
(3, 3, 4, 2026, 0, '2026-04-20 08:55:06', '2026-04-20 08:55:06'),
(4, 4, 4, 2026, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(5, 5, 4, 2026, 0, '2026-04-21 03:13:26', '2026-04-21 03:13:26'),
(6, 3, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(7, 2, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(8, 4, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(9, 1, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(10, 5, 5, 2026, 0, '2026-04-21 03:29:00', '2026-04-21 03:29:00'),
(11, 3, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(12, 2, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(13, 4, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(14, 1, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51'),
(15, 5, 12, 2026, 0, '2026-04-21 03:29:51', '2026-04-21 03:29:51');

-- --------------------------------------------------------

--
-- Table structure for table `travel_orders`
--

CREATE TABLE `travel_orders` (
  `to_id` int(10) UNSIGNED NOT NULL,
  `employee_id` int(10) UNSIGNED NOT NULL,
  `destination` varchar(255) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `purpose` text DEFAULT NULL,
  `assistance_or_labor_allowed` varchar(255) DEFAULT NULL,
  `appropriations` varchar(255) DEFAULT NULL,
  `remarks` text DEFAULT NULL,
  `status` int(11) NOT NULL DEFAULT 1,
  `approved_by` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `rejected_by` int(10) UNSIGNED DEFAULT NULL,
  `rejected_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `travel_orders`
--

INSERT INTO `travel_orders` (`to_id`, `employee_id`, `destination`, `start_date`, `end_date`, `purpose`, `assistance_or_labor_allowed`, `appropriations`, `remarks`, `status`, `approved_by`, `approved_at`, `rejected_by`, `rejected_at`, `created_at`) VALUES
(1, 3, 'asdasd', '2026-04-21', '2026-04-23', 'asdasd', 'asdas', 'asd', 's', 2, 5, '2026-04-21 03:30:37', NULL, NULL, '2026-04-21 00:38:10');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `username` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `role_id` int(10) UNSIGNED NOT NULL,
  `status_id` int(10) UNSIGNED NOT NULL,
  `must_change_password` tinyint(1) NOT NULL DEFAULT 0,
  `is_archived` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role_id`, `status_id`, `must_change_password`, `is_archived`, `created_at`) VALUES
(1, 'admin', 'admin@hris.local', '$2y$10$Yuv7HYKJp2tI4rR86d.D1.1dVEg4mJXez25q.Ax/ixp/49yyWvPK2', 1, 2, 0, 0, '2026-04-19 23:02:20'),
(2, 'sada', 'rd@gmail.com', '$2y$10$D3YMRfGr1N29RB6aFVbsIemLtaj22AVKt/Omu23AZ2e19Bo1o/n5q', 6, 2, 0, 0, '2026-04-20 00:04:42'),
(3, 'adsqweqwe', 'hr@gmail.com', '$2y$10$7cuK88QmkSjZqJfyjV6Ii.AyYE5i46T78o01awNCVOL9.Fi7.8qz2', 2, 2, 0, 0, '2026-04-20 00:05:00'),
(4, 'baba', 'baba@gmail.com', '$2y$10$JIjNCblLDsrg4Nd0iFyale58ZjRgSI9ht6Hyq68T5FbqlGk0NSkSO', 6, 2, 1, 0, '2026-04-20 01:32:57'),
(5, 'adswqeqw', 'rdd@gmail.com', '$2y$10$bo8fNAUgUehVh6txoo4XoOAGyYM3JHX4FsYY4LdyXyrrOdHGnJCIK', 6, 2, 0, 0, '2026-04-20 02:46:56'),
(7, 'bobo', 'bobo@gmail.com', '$2y$10$/JN9wn0ciTirUlCWTAi0e.AoP3u1v23BSHsLOLdjCxKeySrivx3VG', 4, 2, 0, 0, '2026-04-20 03:35:13'),
(9, 'hrr', 'hrr@gmail.com', '$2y$10$AozQArnv85yhPQ2skmbICuBDxlnaNe6bfsOIOQm3fqZlZTbNE4qZG', 2, 2, 0, 0, '2026-04-21 00:43:36'),
(10, 'rddd', 'rddd@gmail.com', '$2y$10$3.BzJI17Npubu1eFrSxshuvT65UTWlbnhhc777rz4EhnMIrAPLOx6', 6, 2, 0, 0, '2026-04-21 01:35:07'),
(11, 'domingo.ancog42', 'domingo.ancog42@gmail.com', '$2y$10$OYKRwRfSUHpTD/oS1F/GUOd7h9Qwg/fYchc9VcvdaDZxMM.1ubULy', 4, 2, 0, 0, '2026-04-21 03:48:29');

-- --------------------------------------------------------

--
-- Table structure for table `user_password_metadata`
--

CREATE TABLE `user_password_metadata` (
  `user_id` int(10) UNSIGNED NOT NULL,
  `password_updated_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_password_metadata`
--

INSERT INTO `user_password_metadata` (`user_id`, `password_updated_at`) VALUES
(2, '2026-04-20 02:49:52'),
(3, '2026-04-20 00:05:39'),
(4, '2026-04-20 01:32:57'),
(5, '2026-04-20 02:47:22'),
(7, '2026-04-20 04:56:16'),
(9, '2026-04-21 00:44:05'),
(10, '2026-04-21 01:35:34'),
(11, '2026-04-21 03:49:29');

-- --------------------------------------------------------

--
-- Table structure for table `user_permissions`
--

CREATE TABLE `user_permissions` (
  `id` int(10) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED NOT NULL,
  `module_key` varchar(100) NOT NULL,
  `module_name` varchar(150) NOT NULL,
  `category` varchar(50) NOT NULL DEFAULT 'General',
  `is_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `actions` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`actions`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `user_permissions`
--

INSERT INTO `user_permissions` (`id`, `user_id`, `module_key`, `module_name`, `category`, `is_enabled`, `actions`, `created_at`, `updated_at`) VALUES
(8, 2, 'Calendar', 'Calendar', 'Core Access', 1, '[\"view\"]', '2026-04-20 02:51:20', '2026-04-20 02:51:20'),
(9, 2, 'Leave Monetization', 'Leave Monetization', 'Leave & Benefits', 1, '[\"view\",\"create\",\"approve\"]', '2026-04-20 02:51:20', '2026-04-20 02:51:20'),
(10, 2, 'Rewards and Recognition', 'Rewards and Recognition', 'Reports & Recognition', 1, '[\"view\",\"create\",\"edit\"]', '2026-04-20 02:51:20', '2026-04-20 02:51:20'),
(17, 5, 'Profile', 'My Profile', 'Core Access', 1, '[\"view\",\"edit\"]', '2026-04-20 03:31:12', '2026-04-20 03:31:12');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_logs_category` (`category`),
  ADD KEY `idx_audit_logs_created_at` (`created_at`);

--
-- Indexes for table `backup_archives`
--
ALTER TABLE `backup_archives`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_backup_archives_created_at` (`created_at`);

--
-- Indexes for table `certificate_templates`
--
ALTER TABLE `certificate_templates`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_certificate_templates_updated_at` (`updated_at`);

--
-- Indexes for table `compensatory`
--
ALTER TABLE `compensatory`
  ADD PRIMARY KEY (`cto_id`),
  ADD KEY `idx_compensatory_employee_id` (`employee_id`),
  ADD KEY `idx_compensatory_status` (`status`),
  ADD KEY `idx_compensatory_approved_by` (`approved_by`),
  ADD KEY `idx_compensatory_rejected_by` (`rejected_by`);

--
-- Indexes for table `designations`
--
ALTER TABLE `designations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_designations_division_name` (`division_id`,`name`),
  ADD KEY `idx_designations_division_id` (`division_id`);

--
-- Indexes for table `divisions`
--
ALTER TABLE `divisions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_divisions_name` (`name`);

--
-- Indexes for table `dtr`
--
ALTER TABLE `dtr`
  ADD PRIMARY KEY (`attendance_id`),
  ADD UNIQUE KEY `uniq_dtr_employee_date` (`employee_id`,`attendance_date`),
  ADD KEY `idx_dtr_attendance_date` (`attendance_date`);

--
-- Indexes for table `employees`
--
ALTER TABLE `employees`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_employees_employee_id` (`employee_id`),
  ADD KEY `idx_employees_division_id` (`division_id`),
  ADD KEY `idx_employees_designation_id` (`designation_id`);

--
-- Indexes for table `employee_certificates`
--
ALTER TABLE `employee_certificates`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_employee_certificates_employee_id` (`employee_id`),
  ADD KEY `idx_employee_certificates_template_id` (`template_id`);

--
-- Indexes for table `gsis`
--
ALTER TABLE `gsis`
  ADD PRIMARY KEY (`gsis_id`),
  ADD UNIQUE KEY `uniq_gsis_employee_period` (`employee_id`,`deduction_year`,`deduction_month`),
  ADD KEY `idx_gsis_deduction_period` (`deduction_year`,`deduction_month`);

--
-- Indexes for table `hdmf`
--
ALTER TABLE `hdmf`
  ADD PRIMARY KEY (`hdmf_id`),
  ADD UNIQUE KEY `uniq_hdmf_employee_period` (`employee_id`,`deduction_year`,`deduction_month`),
  ADD KEY `idx_hdmf_deduction_period` (`deduction_year`,`deduction_month`);

--
-- Indexes for table `leave_balance`
--
ALTER TABLE `leave_balance`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_leave_balance_employee_type` (`employee_id`,`leave_type`),
  ADD KEY `idx_leave_balance_employee_id` (`employee_id`);

--
-- Indexes for table `leave_request`
--
ALTER TABLE `leave_request`
  ADD PRIMARY KEY (`leave_id`),
  ADD KEY `idx_leave_request_employee_id` (`employee_id`),
  ADD KEY `idx_leave_request_status` (`status`),
  ADD KEY `idx_leave_request_approved_by` (`approved_by`),
  ADD KEY `idx_leave_request_rejected_by` (`rejected_by`);

--
-- Indexes for table `leave_types`
--
ALTER TABLE `leave_types`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_leave_types_name` (`name`),
  ADD KEY `idx_leave_types_sort_order` (`sort_order`);

--
-- Indexes for table `loans`
--
ALTER TABLE `loans`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_loans_employee_id` (`employee_id`),
  ADD KEY `idx_loans_status` (`status`),
  ADD KEY `idx_loans_period` (`start_date`,`end_date`);

--
-- Indexes for table `loan_payments`
--
ALTER TABLE `loan_payments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_loan_payments_period` (`loan_id`,`payroll_year`,`payroll_month`),
  ADD KEY `idx_loan_payments_employee_id` (`employee_id`),
  ADD KEY `idx_loan_payments_payroll_period` (`payroll_year`,`payroll_month`);

--
-- Indexes for table `opcr_items`
--
ALTER TABLE `opcr_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_opcr_items_record_id` (`opcr_record_id`),
  ADD KEY `idx_opcr_items_sort_order` (`sort_order`);

--
-- Indexes for table `opcr_records`
--
ALTER TABLE `opcr_records`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_opcr_records_owner_user_id` (`owner_user_id`),
  ADD KEY `idx_opcr_records_owner_employee_id` (`owner_employee_id`),
  ADD KEY `idx_opcr_records_status` (`status`),
  ADD KEY `idx_opcr_records_fiscal_year` (`fiscal_year`);

--
-- Indexes for table `other_deduction`
--
ALTER TABLE `other_deduction`
  ADD PRIMARY KEY (`other_deduction_id`),
  ADD UNIQUE KEY `uniq_other_deduction_employee_period` (`employee_id`,`deduction_year`,`deduction_month`),
  ADD KEY `idx_other_deduction_period` (`deduction_year`,`deduction_month`);

--
-- Indexes for table `password_reset_codes`
--
ALTER TABLE `password_reset_codes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_password_reset_codes_user_id` (`user_id`),
  ADD KEY `idx_password_reset_codes_expires_at` (`expires_at`);

--
-- Indexes for table `pass_slips`
--
ALTER TABLE `pass_slips`
  ADD PRIMARY KEY (`ps_id`),
  ADD KEY `idx_pass_slips_employee_id` (`employee_id`),
  ADD KEY `idx_pass_slips_status` (`status`),
  ADD KEY `idx_pass_slips_approved_by` (`approved_by`),
  ADD KEY `idx_pass_slips_rejected_by` (`rejected_by`);

--
-- Indexes for table `payroll`
--
ALTER TABLE `payroll`
  ADD PRIMARY KEY (`payroll_id`),
  ADD UNIQUE KEY `uniq_payroll_period_division` (`payroll_year`,`payroll_month`,`division_id`),
  ADD KEY `idx_payroll_generated_at` (`generated_at`),
  ADD KEY `idx_payroll_division_id` (`division_id`),
  ADD KEY `idx_payroll_generated_by_actor_id` (`generated_by_actor_id`);

--
-- Indexes for table `payroll_deduction`
--
ALTER TABLE `payroll_deduction`
  ADD PRIMARY KEY (`payroll_deduction_id`),
  ADD UNIQUE KEY `uniq_payroll_deduction_payroll_employee` (`payroll_id`,`employee_id`),
  ADD KEY `idx_payroll_deduction_employee_id` (`employee_id`),
  ADD KEY `idx_payroll_deduction_gsis_id` (`gsis_id`),
  ADD KEY `idx_payroll_deduction_phic_id` (`phic_id`),
  ADD KEY `idx_payroll_deduction_hdmf_id` (`hdmf_id`),
  ADD KEY `idx_payroll_deduction_other_deduction_id` (`other_deduction_id`),
  ADD KEY `idx_payroll_deduction_tax_id` (`tax_id`);

--
-- Indexes for table `phic`
--
ALTER TABLE `phic`
  ADD PRIMARY KEY (`phic_id`),
  ADD UNIQUE KEY `uniq_phic_employee_period` (`employee_id`,`deduction_year`,`deduction_month`),
  ADD KEY `idx_phic_deduction_period` (`deduction_year`,`deduction_month`);

--
-- Indexes for table `rewards`
--
ALTER TABLE `rewards`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_rewards_employee_id` (`employee_id`),
  ADD KEY `idx_rewards_certificate_id` (`certificate_id`),
  ADD KEY `idx_rewards_status` (`status`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_roles_name` (`name`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_role_module` (`role_id`,`module_key`),
  ADD KEY `idx_role_permissions_role_id` (`role_id`),
  ADD KEY `idx_role_permissions_module_key` (`module_key`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`setting_key`);

--
-- Indexes for table `status`
--
ALTER TABLE `status`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_status_name` (`name`);

--
-- Indexes for table `tax`
--
ALTER TABLE `tax`
  ADD PRIMARY KEY (`tax_id`),
  ADD UNIQUE KEY `uniq_tax_employee_period` (`employee_id`,`deduction_year`,`deduction_month`),
  ADD KEY `idx_tax_deduction_period` (`deduction_year`,`deduction_month`);

--
-- Indexes for table `travel_orders`
--
ALTER TABLE `travel_orders`
  ADD PRIMARY KEY (`to_id`),
  ADD KEY `idx_travel_orders_employee_id` (`employee_id`),
  ADD KEY `idx_travel_orders_status` (`status`),
  ADD KEY `idx_travel_orders_approved_by` (`approved_by`),
  ADD KEY `idx_travel_orders_rejected_by` (`rejected_by`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_users_username` (`username`),
  ADD UNIQUE KEY `uniq_users_email` (`email`),
  ADD KEY `idx_users_role_id` (`role_id`),
  ADD KEY `idx_users_status_id` (`status_id`);

--
-- Indexes for table `user_password_metadata`
--
ALTER TABLE `user_password_metadata`
  ADD PRIMARY KEY (`user_id`);

--
-- Indexes for table `user_permissions`
--
ALTER TABLE `user_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uniq_user_module` (`user_id`,`module_key`),
  ADD KEY `idx_user_permissions_user_id` (`user_id`),
  ADD KEY `idx_user_permissions_module_key` (`module_key`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=119;

--
-- AUTO_INCREMENT for table `backup_archives`
--
ALTER TABLE `backup_archives`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `certificate_templates`
--
ALTER TABLE `certificate_templates`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `compensatory`
--
ALTER TABLE `compensatory`
  MODIFY `cto_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `designations`
--
ALTER TABLE `designations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=65;

--
-- AUTO_INCREMENT for table `divisions`
--
ALTER TABLE `divisions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `dtr`
--
ALTER TABLE `dtr`
  MODIFY `attendance_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `employees`
--
ALTER TABLE `employees`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `employee_certificates`
--
ALTER TABLE `employee_certificates`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `gsis`
--
ALTER TABLE `gsis`
  MODIFY `gsis_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `hdmf`
--
ALTER TABLE `hdmf`
  MODIFY `hdmf_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `leave_balance`
--
ALTER TABLE `leave_balance`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `leave_request`
--
ALTER TABLE `leave_request`
  MODIFY `leave_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `leave_types`
--
ALTER TABLE `leave_types`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=17;

--
-- AUTO_INCREMENT for table `loans`
--
ALTER TABLE `loans`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `loan_payments`
--
ALTER TABLE `loan_payments`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `opcr_items`
--
ALTER TABLE `opcr_items`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `opcr_records`
--
ALTER TABLE `opcr_records`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `other_deduction`
--
ALTER TABLE `other_deduction`
  MODIFY `other_deduction_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `password_reset_codes`
--
ALTER TABLE `password_reset_codes`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `pass_slips`
--
ALTER TABLE `pass_slips`
  MODIFY `ps_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `payroll`
--
ALTER TABLE `payroll`
  MODIFY `payroll_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `payroll_deduction`
--
ALTER TABLE `payroll_deduction`
  MODIFY `payroll_deduction_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

--
-- AUTO_INCREMENT for table `phic`
--
ALTER TABLE `phic`
  MODIFY `phic_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `rewards`
--
ALTER TABLE `rewards`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `role_permissions`
--
ALTER TABLE `role_permissions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=446;

--
-- AUTO_INCREMENT for table `status`
--
ALTER TABLE `status`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `tax`
--
ALTER TABLE `tax`
  MODIFY `tax_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `travel_orders`
--
ALTER TABLE `travel_orders`
  MODIFY `to_id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `user_permissions`
--
ALTER TABLE `user_permissions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `compensatory`
--
ALTER TABLE `compensatory`
  ADD CONSTRAINT `fk_compensatory_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_compensatory_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_compensatory_rejected_by` FOREIGN KEY (`rejected_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `designations`
--
ALTER TABLE `designations`
  ADD CONSTRAINT `fk_designations_division_id` FOREIGN KEY (`division_id`) REFERENCES `divisions` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `dtr`
--
ALTER TABLE `dtr`
  ADD CONSTRAINT `fk_dtr_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`employee_id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `employees`
--
ALTER TABLE `employees`
  ADD CONSTRAINT `fk_employees_designation_id` FOREIGN KEY (`designation_id`) REFERENCES `designations` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_employees_division_id` FOREIGN KEY (`division_id`) REFERENCES `divisions` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `employee_certificates`
--
ALTER TABLE `employee_certificates`
  ADD CONSTRAINT `fk_employee_certificates_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_employee_certificates_template_id` FOREIGN KEY (`template_id`) REFERENCES `certificate_templates` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `gsis`
--
ALTER TABLE `gsis`
  ADD CONSTRAINT `fk_gsis_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `hdmf`
--
ALTER TABLE `hdmf`
  ADD CONSTRAINT `fk_hdmf_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `leave_balance`
--
ALTER TABLE `leave_balance`
  ADD CONSTRAINT `fk_leave_balance_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `leave_request`
--
ALTER TABLE `leave_request`
  ADD CONSTRAINT `fk_leave_request_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_leave_request_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_leave_request_rejected_by` FOREIGN KEY (`rejected_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `loans`
--
ALTER TABLE `loans`
  ADD CONSTRAINT `fk_loans_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `loan_payments`
--
ALTER TABLE `loan_payments`
  ADD CONSTRAINT `fk_loan_payments_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_loan_payments_loan_id` FOREIGN KEY (`loan_id`) REFERENCES `loans` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `opcr_items`
--
ALTER TABLE `opcr_items`
  ADD CONSTRAINT `fk_opcr_items_record_id` FOREIGN KEY (`opcr_record_id`) REFERENCES `opcr_records` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `opcr_records`
--
ALTER TABLE `opcr_records`
  ADD CONSTRAINT `fk_opcr_records_owner_employee_id` FOREIGN KEY (`owner_employee_id`) REFERENCES `employees` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_opcr_records_owner_user_id` FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `other_deduction`
--
ALTER TABLE `other_deduction`
  ADD CONSTRAINT `fk_other_deduction_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `password_reset_codes`
--
ALTER TABLE `password_reset_codes`
  ADD CONSTRAINT `fk_password_reset_codes_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `pass_slips`
--
ALTER TABLE `pass_slips`
  ADD CONSTRAINT `fk_pass_slips_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pass_slips_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pass_slips_rejected_by` FOREIGN KEY (`rejected_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `payroll`
--
ALTER TABLE `payroll`
  ADD CONSTRAINT `fk_payroll_division_id` FOREIGN KEY (`division_id`) REFERENCES `divisions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_generated_by_actor_id` FOREIGN KEY (`generated_by_actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `payroll_deduction`
--
ALTER TABLE `payroll_deduction`
  ADD CONSTRAINT `fk_payroll_deduction_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_deduction_gsis_id` FOREIGN KEY (`gsis_id`) REFERENCES `gsis` (`gsis_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_deduction_hdmf_id` FOREIGN KEY (`hdmf_id`) REFERENCES `hdmf` (`hdmf_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_deduction_other_deduction_id` FOREIGN KEY (`other_deduction_id`) REFERENCES `other_deduction` (`other_deduction_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_deduction_payroll_id` FOREIGN KEY (`payroll_id`) REFERENCES `payroll` (`payroll_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_deduction_phic_id` FOREIGN KEY (`phic_id`) REFERENCES `phic` (`phic_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_payroll_deduction_tax_id` FOREIGN KEY (`tax_id`) REFERENCES `tax` (`tax_id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `phic`
--
ALTER TABLE `phic`
  ADD CONSTRAINT `fk_phic_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `rewards`
--
ALTER TABLE `rewards`
  ADD CONSTRAINT `fk_rewards_certificate_id` FOREIGN KEY (`certificate_id`) REFERENCES `employee_certificates` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rewards_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `fk_role_permissions_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `tax`
--
ALTER TABLE `tax`
  ADD CONSTRAINT `fk_tax_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `travel_orders`
--
ALTER TABLE `travel_orders`
  ADD CONSTRAINT `fk_travel_orders_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_travel_orders_employee_id` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_travel_orders_rejected_by` FOREIGN KEY (`rejected_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_role_id` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_status_id` FOREIGN KEY (`status_id`) REFERENCES `status` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `user_password_metadata`
--
ALTER TABLE `user_password_metadata`
  ADD CONSTRAINT `fk_user_password_metadata_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `user_permissions`
--
ALTER TABLE `user_permissions`
  ADD CONSTRAINT `fk_user_permissions_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
