-- phpMyAdmin SQL Dump
-- version 5.1.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 19, 2026 at 04:36 AM
-- Server version: 10.4.22-MariaDB
-- PHP Version: 8.1.1

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `nyakabaya_attendance`
--

-- --------------------------------------------------------

--
-- Table structure for table `attendance_fines`
--

CREATE TABLE `attendance_fines` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `member_id` int(10) UNSIGNED NOT NULL,
  `session_id` int(10) UNSIGNED NOT NULL,
  `amount` decimal(10,2) NOT NULL DEFAULT 2000.00,
  `original_amount` decimal(10,2) NOT NULL DEFAULT 2000.00,
  `status` enum('unpaid','paid','reversed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unpaid',
  `created_by` int(10) UNSIGNED NOT NULL,
  `confirmed_by` int(10) UNSIGNED DEFAULT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  `reversed_by` int(10) UNSIGNED DEFAULT NULL,
  `reversed_at` datetime DEFAULT NULL,
  `reversal_reason` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `deadline_session_id` int(10) UNSIGNED DEFAULT NULL,
  `deadline_year` smallint(5) UNSIGNED DEFAULT NULL,
  `deadline_month` tinyint(3) UNSIGNED DEFAULT NULL,
  `increased` tinyint(1) NOT NULL DEFAULT 0,
  `increased_at` datetime DEFAULT NULL,
  `increased_by` int(10) UNSIGNED DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Table structure for table `attendance_records`
--

CREATE TABLE `attendance_records` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `session_id` int(10) UNSIGNED NOT NULL,
  `member_id` int(10) UNSIGNED NOT NULL,
  `status` enum('present','absent','excused') COLLATE utf8mb4_unicode_ci NOT NULL,
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `recorded_by` int(10) UNSIGNED NOT NULL,
  `recorded_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `attendance_sessions`
--

CREATE TABLE `attendance_sessions` (
  `id` int(10) UNSIGNED NOT NULL,
  `year` smallint(5) UNSIGNED NOT NULL,
  `month` tinyint(3) UNSIGNED NOT NULL,
  `status` enum('draft','in_progress','completed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` int(10) UNSIGNED NOT NULL,
  `finalized_by` int(10) UNSIGNED DEFAULT NULL,
  `finalized_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` int(10) UNSIGNED DEFAULT NULL,
  `action` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `ip_address` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `entity_type`, `entity_id`, `details`, `ip_address`, `created_at`) VALUES
(1, 1, 'auth.login', 'user', '1', NULL, '::ffff:127.0.0.1', '2026-11-06 23:14:34'),
(2, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-06 23:27:33'),
(3, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-06 23:34:57'),
(4, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-06 23:36:41'),
(5, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Nyakabaya Family Attendance Management System\",\"default_language\":\"rw\",\"default_theme\":\"light\",\"current_attendance_year\":\"2026\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"false\",\"allow_member_self_registration\":\"false\"}}', '::1', '2026-11-07 13:06:35'),
(6, 1, 'member.create', 'member', '1', '{\"memberCode\":\"NK-2026-00001\",\"fullName\":\"isabwe nyakabaya\"}', '::1', '2026-11-07 13:11:37'),
(7, 1, 'attendance.session.create', 'attendance_session', '1', '{\"year\":2026,\"month\":11}', '::1', '2026-11-07 13:14:34'),
(8, 1, 'attendance.records.save', 'attendance_session', '1', '{\"count\":1,\"statuses\":[\"present\"]}', '::1', '2026-11-07 13:17:17'),
(10, 1, 'attendance.records.save', 'attendance_session', '1', '{\"count\":2,\"statuses\":[\"present\",\"absent\"]}', '::1', '2026-11-07 13:24:42'),
(11, 1, 'auth.login', 'user', '1', NULL, '::ffff:127.0.0.1', '2026-11-07 14:41:04'),
(12, 1, 'auth.login', 'user', '1', NULL, '::ffff:127.0.0.1', '2026-11-07 14:41:34'),
(13, 1, 'member.create', 'member', '3', '{\"memberCode\":\"NK-2026-00003\",\"fullName\":\"karori nyakabaya\"}', '::1', '2026-11-07 18:55:59'),
(14, 1, 'attendance.session.create', 'attendance_session', '2', '{\"year\":2026,\"month\":1}', '::1', '2026-11-07 18:56:57'),
(15, 1, 'attendance.records.save', 'attendance_session', '2', '{\"count\":1,\"statuses\":[\"present\"]}', '::1', '2026-11-07 18:57:41'),
(16, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"rw\",\"default_theme\":\"light\",\"current_attendance_year\":\"2026\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"false\",\"allow_member_self_registration\":\"false\"}}', '::1', '2026-11-07 19:06:58'),
(17, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-07 19:35:16'),
(18, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-07 19:36:22'),
(19, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-11 18:37:49'),
(20, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-11 18:59:05'),
(21, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-11 18:59:24'),
(22, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-15 12:36:19'),
(23, 1, 'attendance.session.create', 'attendance_session', '3', '{\"year\":2026,\"month\":2}', '::1', '2026-11-15 12:46:02'),
(24, 1, 'attendance.records.save', 'attendance_session', '3', '{\"count\":3,\"statuses\":[\"present\",\"absent\",\"present\"]}', '::1', '2026-11-15 12:47:18'),
(25, 1, 'member.status', 'member', '3', '{\"from\":\"active\",\"to\":\"inactive\"}', '::1', '2026-11-15 14:37:13'),
(26, 1, 'attendance.session.create', 'attendance_session', '6', '{\"year\":2026,\"month\":3}', '::1', '2026-11-15 14:39:16'),
(27, 1, 'attendance.records.save', 'attendance_session', '6', '{\"count\":2,\"statuses\":[\"absent\",\"absent\"]}', '::1', '2026-11-15 14:40:30'),
(28, 1, 'member.status', 'member', '3', '{\"from\":\"inactive\",\"to\":\"active\"}', '::1', '2026-11-15 14:42:25'),
(29, 1, 'attendance.records.save', 'attendance_session', '6', '{\"count\":3,\"statuses\":[\"absent\",\"absent\",\"present\"]}', '::1', '2026-11-15 14:42:47'),
(31, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-16 20:20:40'),
(33, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-17 22:14:14'),
(34, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-21 19:43:59'),
(35, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"rw\",\"default_theme\":\"light\",\"current_attendance_year\":\"2026\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-11-21 19:58:43'),
(36, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-21 19:59:58'),
(37, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-21 20:00:27'),
(38, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"rw\",\"default_theme\":\"dark\",\"current_attendance_year\":\"2026\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-11-21 21:11:11'),
(39, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-21 21:47:50'),
(40, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-22 20:40:06'),
(41, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-22 21:20:02'),
(42, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-23 18:57:49'),
(43, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-23 19:58:29'),
(44, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-23 20:52:01'),
(47, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-25 17:36:33'),
(48, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-25 17:45:50'),
(49, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-25 17:45:54'),
(50, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-25 19:19:07'),
(51, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-25 19:19:08'),
(52, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 09:14:05'),
(53, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-26 13:13:22'),
(54, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 13:14:56'),
(59, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 18:17:20'),
(60, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 18:17:20'),
(61, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 18:17:20'),
(62, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 18:26:58'),
(64, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-26 21:07:56'),
(65, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-26 21:09:07'),
(66, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-26 21:09:07'),
(67, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-26 21:09:45'),
(68, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-26 21:09:45'),
(69, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-26 21:11:12'),
(70, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-26 21:11:12'),
(71, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-26 21:12:12'),
(72, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 05:48:42'),
(73, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 05:49:10'),
(74, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 05:49:10'),
(75, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 06:39:09'),
(76, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918\"}', '::1', '2026-11-27 06:44:38'),
(77, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918\"}', '::1', '2026-11-27 06:44:44'),
(78, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918\"}', '::1', '2026-11-27 06:44:58'),
(79, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-27 06:45:32'),
(80, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 06:45:48'),
(81, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 06:47:02'),
(82, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:48:16'),
(83, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:48:16'),
(84, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:52:52'),
(85, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:52:52'),
(86, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:53:12'),
(87, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:53:12'),
(88, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:53:25'),
(89, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:53:25'),
(90, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-27 06:56:27'),
(91, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 06:57:09'),
(92, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:58:01'),
(93, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 06:58:01'),
(94, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 07:00:49'),
(95, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 07:00:49'),
(98, 1, 'fine.create', 'fine', '3', '{\"memberId\":1,\"sessionId\":6,\"amount\":1000,\"year\":2026,\"month\":3}', NULL, '2026-11-27 09:24:41'),
(102, 1, 'fine.increase', 'fine', '3', '{\"fineId\":3,\"from\":2000,\"to\":4000,\"triggerSessionId\":1,\"triggerYear\":2026,\"triggerMonth\":11}', 'database-init', '2026-11-27 10:50:52'),
(106, 1, 'fine.increase', 'fine', '3', '{\"fineId\":3,\"from\":2000,\"to\":4000,\"triggerSessionId\":1,\"triggerYear\":2026,\"triggerMonth\":11}', 'database-init', '2026-11-27 14:24:07'),
(108, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 15:16:34'),
(109, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 15:16:55'),
(110, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-27 15:17:18'),
(111, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-27 15:17:19'),
(113, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:21:40'),
(114, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:21:40'),
(115, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:25:31'),
(116, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:25:31'),
(117, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-27 15:26:39'),
(118, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-27 15:26:39'),
(119, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:29:54'),
(120, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:29:54'),
(121, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:44:54'),
(122, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 15:44:54'),
(123, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":3,\"year\":2026,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', 'database-init', '2026-11-27 16:24:22'),
(124, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":6,\"year\":2026,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', 'database-init', '2026-11-27 16:24:22'),
(125, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":1,\"year\":2026,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', 'database-init', '2026-11-27 16:24:22'),
(126, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 16:29:04'),
(127, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-27 17:26:43'),
(128, 1, 'member.status', 'member', '3', '{\"from\":\"active\",\"to\":\"inactive\"}', '::1', '2026-11-27 17:48:54'),
(129, 1, 'report.member', 'report', '2026', '{\"memberId\":3,\"year\":2026}', '::1', '2026-11-27 17:49:38'),
(130, 1, 'report.member', 'report', '2026', '{\"memberId\":3,\"year\":2026}', '::1', '2026-11-27 17:49:39'),
(131, 1, 'member.delete', 'member', '3', '{\"memberCode\":\"NK-2026-00003\",\"fullName\":\"karori nyakabaya\",\"attendanceRecordsDeleted\":3}', '::1', '2026-11-27 17:49:59'),
(132, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-27 17:52:33'),
(133, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-27 17:52:33'),
(135, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-27 17:52:46'),
(137, 1, 'fine.correction.reverse', 'fine', '3', '{\"fineId\":3,\"reason\":\"m nk\",\"amount\":\"4000.00\"}', '::1', '2026-11-27 17:56:27'),
(138, 1, 'fine.correction.reinstate', 'fine', '3', '{\"fineId\":3,\"reason\":\"aas\"}', '::1', '2026-11-27 17:58:21'),
(139, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":3,\"year\":2026,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-11-27 17:59:04'),
(140, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":6,\"year\":2026,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-11-27 17:59:04'),
(141, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":1,\"year\":2026,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-11-27 17:59:04'),
(142, 1, 'fine.process', 'fine', NULL, '{\"triggeredBy\":1}', '::1', '2026-11-27 17:59:05'),
(143, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":3,\"year\":2026,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-11-27 17:59:06'),
(144, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":6,\"year\":2026,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-11-27 17:59:06'),
(145, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":1,\"year\":2026,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-11-27 17:59:06'),
(146, 1, 'fine.process', 'fine', NULL, '{\"triggeredBy\":1}', '::1', '2026-11-27 17:59:06'),
(147, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 17:59:15'),
(148, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-27 17:59:15'),
(149, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-27 18:01:06'),
(150, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-27 18:01:06'),
(151, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 13:04:40'),
(152, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 13:21:00'),
(153, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 13:21:55'),
(154, 1, 'member.create', 'member', '6', '{\"memberCode\":\"NK-2026-00006\",\"fullName\":\"nkurunziza emmanuel nyakabaya\"}', '::1', '2026-11-28 13:25:17'),
(155, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:25:18'),
(156, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:25:19'),
(157, 1, 'member.update', 'member', '6', '{\"changes\":{\"firstName\":\"nkurunziza  gasana\",\"lastName\":\"nyakabaya\",\"gender\":\"male\",\"phone\":\"\",\"email\":\"\",\"dateOfBirth\":\"2026-11-09\",\"address\":\"\",\"notes\":\"\",\"status\":\"active\"}}', '::1', '2026-11-28 13:25:41'),
(158, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:25:42'),
(159, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:25:42'),
(160, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:26:07'),
(161, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:26:07'),
(162, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:26:39'),
(163, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:26:39'),
(164, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:27:10'),
(165, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:27:10'),
(166, 1, 'member.update', 'member', '6', '{\"changes\":{\"firstName\":\"nkurunziza  gasana\",\"lastName\":\"nyakabaya\",\"gender\":\"male\",\"phone\":\"\",\"email\":\"\",\"dateOfBirth\":\"2026-11-09\",\"address\":\"\",\"notes\":\"\",\"status\":\"active\"}}', '::1', '2026-11-28 13:27:40'),
(167, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:27:40'),
(168, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:27:41'),
(169, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:28:25'),
(170, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:28:25'),
(171, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:28:37'),
(172, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:28:37'),
(173, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:29:09'),
(174, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:29:09'),
(175, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:29:18'),
(176, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:29:18'),
(177, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:29:23'),
(178, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:29:23'),
(179, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:32:00'),
(180, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:32:00'),
(181, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:46:36'),
(182, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:46:37'),
(183, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:47:07'),
(184, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 13:47:07'),
(185, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:47:12'),
(186, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:47:15'),
(187, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:26'),
(188, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:26'),
(189, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:28'),
(190, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:28'),
(191, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:47'),
(192, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:48'),
(193, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 13:47:58'),
(194, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:49:03'),
(195, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 13:49:03'),
(196, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":3,\"year\":2026,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', 'database-init', '2026-11-28 14:03:45'),
(197, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":6,\"year\":2026,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', 'database-init', '2026-11-28 14:03:45'),
(198, 1, 'fine.create.skipped', 'attendance_record', '2', '{\"memberId\":2,\"sessionId\":1,\"year\":2026,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', 'database-init', '2026-11-28 14:03:45'),
(199, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 17:00:12'),
(200, 1, 'member.create', 'member', '7', '{\"memberCode\":\"NK-2026-007\",\"fullName\":\"kagayano vedaste\"}', '::1', '2026-11-28 17:01:53'),
(201, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-28 17:01:55'),
(202, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-28 17:01:55'),
(203, 1, 'member.update', 'member', '7', '{\"changes\":{\"firstName\":\"kagayano\",\"lastName\":\"venuste\",\"gender\":\"male\",\"phone\":\"\",\"email\":\"\",\"dateOfBirth\":\"2026-11-16\",\"address\":\"luko\",\"notes\":\"n lmnkl\",\"status\":\"active\"}}', '::1', '2026-11-28 17:02:33'),
(204, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-28 17:02:34'),
(205, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-28 17:02:34'),
(206, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 17:03:09'),
(207, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 17:03:09'),
(208, 1, 'member.status', 'member', '6', '{\"from\":\"active\",\"to\":\"inactive\"}', '::1', '2026-11-28 17:03:14'),
(209, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 17:03:14'),
(210, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 17:03:55'),
(211, 1, 'report.member', 'report', '2026', '{\"memberId\":6,\"year\":2026}', '::1', '2026-11-28 17:03:55'),
(212, 1, 'member.delete', 'member', '6', '{\"memberCode\":\"NK-2026-006\",\"fullName\":\"nkurunziza  gasana nyakabaya\",\"attendanceRecordsDeleted\":0}', '::1', '2026-11-28 17:04:00'),
(213, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 17:04:56'),
(214, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 17:04:56'),
(215, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 17:27:44'),
(216, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 17:29:30'),
(220, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 18:06:47'),
(221, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 18:07:05'),
(222, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 18:07:05'),
(223, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 18:11:42'),
(224, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 18:11:42'),
(225, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 18:12:23'),
(226, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 18:12:23'),
(227, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 18:12:48'),
(228, 1, 'report.member', 'report', '2026', '{\"memberId\":2,\"year\":2026}', '::1', '2026-11-28 18:12:48'),
(229, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 18:20:48'),
(230, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 18:20:48'),
(231, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 18:22:52'),
(232, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 18:22:52'),
(233, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 18:23:37'),
(234, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 18:23:37'),
(235, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 18:43:54'),
(236, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 19:11:54'),
(237, 1, 'report.member', 'report', '2026', '{\"memberId\":5,\"year\":2026}', '::1', '2026-11-28 19:12:24'),
(238, 1, 'report.member', 'report', '2026', '{\"memberId\":5,\"year\":2026}', '::1', '2026-11-28 19:12:24'),
(239, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 19:15:57'),
(240, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 19:15:58'),
(241, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 19:32:08'),
(242, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 19:49:41'),
(249, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 20:07:08'),
(251, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 20:35:12'),
(252, 1, 'attendance.session.create', 'attendance_session', '15', '{\"year\":2026,\"month\":12}', '::1', '2026-11-28 20:37:42'),
(255, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 20:54:31'),
(262, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-28 21:03:30'),
(263, 1, 'attendance.records.save', 'attendance_session', '15', '{\"count\":3}', '::1', '2026-11-28 21:04:34'),
(270, 1, 'attendance.session.finalize', 'attendance_session', '15', '{\"year\":2026,\"month\":12}', '::1', '2026-11-28 21:28:08'),
(271, 1, 'attendance.session.reopen', 'attendance_session', '15', '{\"year\":2026,\"month\":12}', '::1', '2026-11-28 21:29:46'),
(272, 1, 'report.member', 'report', '2026', '{\"memberId\":5,\"year\":2026}', '::1', '2026-11-28 21:30:19'),
(273, 1, 'report.member', 'report', '2026', '{\"memberId\":5,\"year\":2026}', '::1', '2026-11-28 21:30:19'),
(274, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 21:35:35'),
(275, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 21:35:35'),
(276, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 21:37:07'),
(277, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 21:37:07'),
(278, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 21:37:38'),
(279, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 21:37:46'),
(280, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 21:37:47'),
(281, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 21:40:50'),
(282, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-28 21:40:50'),
(283, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 21:41:17'),
(284, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-28 21:41:17'),
(285, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-28 21:52:42'),
(286, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 12:11:42'),
(287, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-29 12:31:53'),
(288, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 12:40:09'),
(289, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 12:42:28'),
(290, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 12:56:47'),
(291, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 12:56:47'),
(292, NULL, 'attendance.session.auto_finalize', 'attendance_session', '15', '{\"year\":2026,\"month\":12}', NULL, '2026-11-29 13:02:56'),
(294, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:10:35'),
(295, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:10:35'),
(297, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:10:54'),
(298, 1, 'attendance.session.create', 'attendance_session', '22', '{\"year\":2026,\"month\":7}', '::1', '2026-11-29 13:12:19'),
(299, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:12:34'),
(300, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:12:34'),
(302, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:12:38'),
(303, 1, 'attendance.records.save', 'attendance_session', '22', '{\"count\":3}', '::1', '2026-11-29 13:13:24'),
(304, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 13:14:49'),
(305, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 13:14:49'),
(306, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 13:16:10'),
(307, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 13:16:24'),
(308, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 13:16:24'),
(309, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:17:12'),
(310, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:17:12'),
(312, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:17:22'),
(313, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:17:22'),
(314, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:17:32'),
(315, 1, 'report.member', 'report', '2026', '{\"memberId\":10,\"year\":2026}', '::1', '2026-11-29 13:17:32'),
(316, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 13:45:08'),
(317, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 13:45:08'),
(318, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 13:45:33'),
(319, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 13:45:33'),
(320, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 13:48:42'),
(321, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 13:50:44'),
(322, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 13:50:45'),
(323, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 13:50:51'),
(324, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 13:50:51'),
(325, 1, 'report.monthly', 'report', '2026', '{\"year\":2026,\"month\":2}', '::1', '2026-11-29 13:55:38'),
(326, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 13:56:24'),
(327, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 13:56:25'),
(328, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:23:00'),
(329, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:23:01'),
(330, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:23:34'),
(331, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:23:35'),
(332, 1, 'attendance.session.create', 'attendance_session', '23', '{\"year\":2025,\"month\":1}', '::1', '2026-11-29 14:48:13'),
(333, 1, 'attendance.records.save', 'attendance_session', '23', '{\"count\":2}', '::1', '2026-11-29 14:48:27'),
(334, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:48:56'),
(335, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:48:56'),
(336, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:49:06'),
(337, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 14:49:06'),
(338, 1, 'report.member', 'report', '2024', '{\"memberId\":1,\"year\":2024}', '::1', '2026-11-29 14:49:15'),
(339, 1, 'report.member', 'report', '2025', '{\"memberId\":1,\"year\":2025}', '::1', '2026-11-29 14:49:19'),
(340, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 14:49:25'),
(341, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 14:49:26'),
(342, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-11-29 14:49:40'),
(343, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 14:50:31'),
(344, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 14:50:31'),
(345, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 14:50:50'),
(346, 1, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 14:50:50'),
(347, 1, 'report.member', 'report', '2025', '{\"memberId\":7,\"year\":2025}', '::1', '2026-11-29 14:50:54'),
(348, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 14:51:08'),
(349, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 14:51:08'),
(350, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 18:05:08'),
(351, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:06:23'),
(352, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:06:23'),
(353, 1, 'user.update', 'user', '1', '{\"changes\":{\"fullName\":\"Umuyobozi Mukuru\",\"email\":\"admin@nyakabaya.rw\",\"username\":\"admin\",\"roleId\":1,\"isActive\":true}}', '::1', '2026-11-29 18:07:48'),
(354, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-29 18:11:36'),
(355, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 18:11:44'),
(356, 1, 'user.create', 'user', '2', '{\"email\":\"isabwereponse3@gmail.com\",\"username\":\"answer\",\"roleId\":2}', '::1', '2026-11-29 18:14:06'),
(357, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-29 18:14:45'),
(358, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-11-29 18:15:18'),
(359, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:17:29'),
(360, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:17:29'),
(361, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 18:18:26'),
(362, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 18:18:26'),
(363, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-11-29 18:18:41'),
(364, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918\"}', '::1', '2026-11-29 18:19:14'),
(365, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918\"}', '::1', '2026-11-29 18:19:21'),
(366, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-11-29 18:20:06'),
(367, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 18:20:06'),
(368, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 18:20:06'),
(369, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-11-29 18:21:21'),
(370, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918\"}', '::1', '2026-11-29 18:21:38'),
(371, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 18:21:48'),
(372, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:28:35'),
(373, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:28:35'),
(374, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-29 18:28:47'),
(375, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-11-29 18:28:52'),
(376, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:28:57'),
(377, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:28:57'),
(378, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-11-29 18:29:02'),
(379, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 18:29:17'),
(380, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:29:18'),
(381, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 18:29:18'),
(382, 1, 'user.create', 'user', '3', '{\"email\":\"cyuzuzodesire@gmail.com\",\"username\":\"cyuzuzo\",\"roleId\":3}', '::1', '2026-11-29 18:35:09'),
(383, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-29 18:36:44'),
(384, 3, 'auth.login', 'user', '3', NULL, '::1', '2026-11-29 19:03:17'),
(385, 3, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 19:04:04'),
(386, 3, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 19:04:04'),
(387, 3, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 19:04:19'),
(388, 3, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-29 19:04:19'),
(389, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 19:04:47'),
(390, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 19:04:47'),
(391, 3, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 19:05:05'),
(392, 3, 'report.member', 'report', '2026', '{\"memberId\":7,\"year\":2026}', '::1', '2026-11-29 19:05:21'),
(393, 3, 'auth.logout', 'user', '3', NULL, '::1', '2026-11-29 19:06:10'),
(394, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 19:06:41'),
(395, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"light\",\"current_attendance_year\":\"2027\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-11-29 19:07:39'),
(396, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-29 19:20:58'),
(397, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 20:14:31'),
(398, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 20:15:46'),
(399, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 20:15:46'),
(400, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 20:15:49'),
(401, 1, 'fine.payment.confirm', 'fine', '3', '{\"fineId\":3,\"memberId\":1,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-11-29 20:39:09'),
(402, 1, 'fine.process', 'fine', NULL, '{\"triggeredBy\":1}', '::1', '2026-11-29 20:40:46'),
(403, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 21:07:24'),
(410, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-29 21:37:45'),
(411, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:42:19'),
(412, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:42:19'),
(413, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 21:42:25'),
(414, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:44:00'),
(415, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:44:00'),
(416, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 21:44:04'),
(417, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-29 21:53:47'),
(418, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:53:47'),
(419, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:53:56'),
(420, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-11-29 21:53:56'),
(421, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"light\",\"current_attendance_year\":\"2026\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-11-29 22:05:00'),
(422, 1, 'member.create', 'member', '11', '{\"memberCode\":\"NK-2026-008\",\"fullName\":\"gisubizo answer\"}', '::1', '2026-11-29 22:06:06'),
(423, 1, 'report.member', 'report', '2026', '{\"memberId\":11,\"year\":2026}', '::1', '2026-11-29 22:06:08'),
(424, 1, 'report.member', 'report', '2026', '{\"memberId\":11,\"year\":2026}', '::1', '2026-11-29 22:06:08'),
(425, 1, 'member.create', 'member', '12', '{\"memberCode\":\"NK-2026-009\",\"fullName\":\"bayiyi diane\"}', '::1', '2026-11-29 22:06:33'),
(426, 1, 'report.member', 'report', '2026', '{\"memberId\":12,\"year\":2026}', '::1', '2026-11-29 22:06:34'),
(427, 1, 'report.member', 'report', '2026', '{\"memberId\":12,\"year\":2026}', '::1', '2026-11-29 22:06:34'),
(428, 1, 'member.create', 'member', '13', '{\"memberCode\":\"NK-2026-010\",\"fullName\":\"sandra niyomahirwe\"}', '::1', '2026-11-29 22:07:06'),
(429, 1, 'report.member', 'report', '2026', '{\"memberId\":13,\"year\":2026}', '::1', '2026-11-29 22:07:06'),
(430, 1, 'report.member', 'report', '2026', '{\"memberId\":13,\"year\":2026}', '::1', '2026-11-29 22:07:06'),
(431, 1, 'member.create', 'member', '14', '{\"memberCode\":\"NK-2026-011\",\"fullName\":\"raja ebenezer\"}', '::1', '2026-11-29 22:07:27'),
(432, 1, 'report.member', 'report', '2026', '{\"memberId\":14,\"year\":2026}', '::1', '2026-11-29 22:07:27'),
(433, 1, 'report.member', 'report', '2026', '{\"memberId\":14,\"year\":2026}', '::1', '2026-11-29 22:07:27'),
(434, 1, 'member.create', 'member', '15', '{\"memberCode\":\"NK-2026-012\",\"fullName\":\"conf isingizwe\"}', '::1', '2026-11-29 22:07:57'),
(435, 1, 'report.member', 'report', '2026', '{\"memberId\":15,\"year\":2026}', '::1', '2026-11-29 22:07:57'),
(436, 1, 'report.member', 'report', '2026', '{\"memberId\":15,\"year\":2026}', '::1', '2026-11-29 22:07:57'),
(437, 1, 'member.create', 'member', '16', '{\"memberCode\":\"NK-2026-013\",\"fullName\":\"alliance agiraneza\"}', '::1', '2026-11-29 22:08:22'),
(438, 1, 'report.member', 'report', '2026', '{\"memberId\":16,\"year\":2026}', '::1', '2026-11-29 22:08:23'),
(439, 1, 'report.member', 'report', '2026', '{\"memberId\":16,\"year\":2026}', '::1', '2026-11-29 22:08:23'),
(440, 1, 'member.create', 'member', '17', '{\"memberCode\":\"NK-2026-014\",\"fullName\":\"kamana kagabo\"}', '::1', '2026-11-29 22:08:57'),
(441, 1, 'report.member', 'report', '2026', '{\"memberId\":17,\"year\":2026}', '::1', '2026-11-29 22:08:58'),
(442, 1, 'report.member', 'report', '2026', '{\"memberId\":17,\"year\":2026}', '::1', '2026-11-29 22:08:58'),
(443, 1, 'attendance.records.save', 'attendance_session', '22', '{\"count\":9}', '::1', '2026-11-29 22:10:07'),
(444, 1, 'attendance.records.save', 'attendance_session', '22', '{\"count\":9}', '::1', '2026-11-29 22:11:19'),
(445, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 11:11:16'),
(446, NULL, 'attendance.session.auto_finalize', 'attendance_session', '22', '{\"year\":2026,\"month\":7}', NULL, '2026-11-30 11:11:22'),
(447, NULL, 'attendance.session.auto_finalize', 'attendance_session', '23', '{\"year\":2025,\"month\":1}', NULL, '2026-11-30 11:11:22'),
(448, 1, 'fine.create', 'fine', '37', '{\"memberId\":12,\"sessionId\":22,\"amount\":2000,\"year\":2026,\"month\":7}', NULL, '2026-11-30 11:11:26'),
(449, 1, 'fine.create', 'fine', '38', '{\"memberId\":14,\"sessionId\":22,\"amount\":2000,\"year\":2026,\"month\":7}', NULL, '2026-11-30 11:11:27'),
(450, 1, 'fine.increase', 'fine', '37', '{\"fineId\":37,\"from\":2000,\"to\":4000,\"triggerSessionId\":1,\"triggerYear\":2026,\"triggerMonth\":11}', NULL, '2026-11-30 11:11:27'),
(451, 1, 'fine.increase', 'fine', '38', '{\"fineId\":38,\"from\":2000,\"to\":4000,\"triggerSessionId\":1,\"triggerYear\":2026,\"triggerMonth\":11}', NULL, '2026-11-30 11:11:27'),
(452, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-30 11:13:00'),
(453, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-11-30 11:13:00'),
(454, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 11:18:46'),
(455, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 11:18:46'),
(456, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 11:22:51'),
(457, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 11:22:51'),
(458, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 12:31:25'),
(459, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:31:28'),
(460, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:31:28'),
(461, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:48:13'),
(462, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:48:14'),
(463, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:48:19'),
(464, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:58:49'),
(465, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 12:58:49'),
(466, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 13:14:08'),
(467, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 13:14:11'),
(468, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 13:14:12'),
(469, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 13:23:36'),
(470, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 13:23:43'),
(471, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 13:23:43'),
(472, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-30 13:57:09'),
(473, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 13:57:52'),
(474, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-30 14:00:47'),
(475, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 14:03:30'),
(476, 1, 'fine.payment.confirm', 'fine', '38', '{\"fineId\":38,\"memberId\":14,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-11-30 14:08:41'),
(477, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:10:49'),
(478, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:10:49'),
(479, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:10:52'),
(480, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:10:52'),
(481, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:15:36'),
(482, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:15:36'),
(483, 1, 'member.create', 'member', '18', '{\"memberCode\":\"NK-2026-015\",\"fullName\":\"gasore ubushyera\"}', '::1', '2026-11-30 14:17:01'),
(484, 1, 'report.member', 'report', '2026', '{\"memberId\":18,\"year\":2026}', '::1', '2026-11-30 14:17:02'),
(485, 1, 'report.member', 'report', '2026', '{\"memberId\":18,\"year\":2026}', '::1', '2026-11-30 14:17:02'),
(486, 1, 'member.create', 'member', '19', '{\"memberCode\":\"NK-2026-016\",\"fullName\":\"musa innocent\"}', '::1', '2026-11-30 14:18:09'),
(487, 1, 'report.member', 'report', '2026', '{\"memberId\":19,\"year\":2026}', '::1', '2026-11-30 14:18:10'),
(488, 1, 'report.member', 'report', '2026', '{\"memberId\":19,\"year\":2026}', '::1', '2026-11-30 14:18:10'),
(489, 1, 'member.create', 'member', '20', '{\"memberCode\":\"NK-2026-017\",\"fullName\":\"manishimwe juaese\"}', '::1', '2026-11-30 14:18:54'),
(490, 1, 'report.member', 'report', '2026', '{\"memberId\":20,\"year\":2026}', '::1', '2026-11-30 14:18:54'),
(491, 1, 'report.member', 'report', '2026', '{\"memberId\":20,\"year\":2026}', '::1', '2026-11-30 14:18:54'),
(492, 1, 'member.create', 'member', '21', '{\"memberCode\":\"NK-2026-018\",\"fullName\":\"natasha satishi\"}', '::1', '2026-11-30 14:19:22'),
(493, 1, 'report.member', 'report', '2026', '{\"memberId\":21,\"year\":2026}', '::1', '2026-11-30 14:19:22'),
(494, 1, 'report.member', 'report', '2026', '{\"memberId\":21,\"year\":2026}', '::1', '2026-11-30 14:19:22'),
(495, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:21:57'),
(496, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:21:58'),
(497, 1, 'attendance.session.create', 'attendance_session', '33', '{\"year\":2026,\"month\":8}', '::1', '2026-11-30 14:23:34'),
(498, 1, 'attendance.records.save', 'attendance_session', '33', '{\"count\":13}', '::1', '2026-11-30 14:28:40'),
(499, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:28:57'),
(500, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:28:57'),
(501, 1, 'member.create', 'member', '22', '{\"memberCode\":\"NK-2026-019\",\"fullName\":\"kamanzi analada\"}', '::1', '2026-11-30 14:29:57'),
(502, 1, 'report.member', 'report', '2026', '{\"memberId\":22,\"year\":2026}', '::1', '2026-11-30 14:29:57'),
(503, 1, 'report.member', 'report', '2026', '{\"memberId\":22,\"year\":2026}', '::1', '2026-11-30 14:29:58'),
(504, 1, 'member.create', 'member', '23', '{\"memberCode\":\"NK-2026-020\",\"fullName\":\"erneste gisubizo\"}', '::1', '2026-11-30 14:30:24'),
(505, 1, 'report.member', 'report', '2026', '{\"memberId\":23,\"year\":2026}', '::1', '2026-11-30 14:30:24'),
(506, 1, 'report.member', 'report', '2026', '{\"memberId\":23,\"year\":2026}', '::1', '2026-11-30 14:30:24'),
(507, 1, 'member.create', 'member', '24', '{\"memberCode\":\"NK-2026-021\",\"fullName\":\"karedi wabo\"}', '::1', '2026-11-30 14:31:00'),
(508, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:31:00'),
(509, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:31:00'),
(510, 1, 'attendance.records.save', 'attendance_session', '33', '{\"count\":16}', '::1', '2026-11-30 14:31:35'),
(511, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:32:01'),
(512, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:32:01');
INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `entity_type`, `entity_id`, `details`, `ip_address`, `created_at`) VALUES
(513, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:32:40'),
(514, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:32:40'),
(515, 1, 'member.status', 'member', '24', '{\"from\":\"active\",\"to\":\"inactive\"}', '::1', '2026-11-30 14:32:44'),
(516, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:32:44'),
(518, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:33:46'),
(519, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:33:46'),
(521, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:33:51'),
(522, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:34:20'),
(523, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:34:20'),
(525, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:34:23'),
(526, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:34:44'),
(527, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:34:44'),
(529, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:35:27'),
(530, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:35:27'),
(531, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:35:49'),
(532, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:35:49'),
(533, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:36:17'),
(534, 1, 'report.member', 'report', '2026', '{\"memberId\":25,\"year\":2026}', '::1', '2026-11-30 14:36:18'),
(535, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:36:46'),
(536, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:36:46'),
(537, 1, 'member.status', 'member', '24', '{\"from\":\"inactive\",\"to\":\"active\"}', '::1', '2026-11-30 14:36:49'),
(538, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-11-30 14:36:50'),
(539, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:37:43'),
(540, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 14:37:43'),
(541, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-30 14:42:05'),
(542, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 14:42:15'),
(543, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-30 14:53:22'),
(544, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 14:55:17'),
(545, 1, 'auth.login', 'user', '1', NULL, '::ffff:127.0.0.1', '2026-11-30 15:02:55'),
(546, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-11-30 15:20:46'),
(547, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-11-30 15:40:04'),
(548, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-11-30 15:42:01'),
(549, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 08:12:36'),
(550, NULL, 'attendance.session.auto_finalize', 'attendance_session', '33', '{\"year\":2026,\"month\":8}', NULL, '2026-12-01 08:12:51'),
(551, 1, 'fine.create', 'fine', '42', '{\"memberId\":15,\"sessionId\":33,\"amount\":2000,\"year\":2026,\"month\":8}', NULL, '2026-12-01 08:13:08'),
(552, 1, 'fine.create', 'fine', '43', '{\"memberId\":1,\"sessionId\":33,\"amount\":2000,\"year\":2026,\"month\":8}', NULL, '2026-12-01 08:13:08'),
(553, 1, 'fine.increase', 'fine', '42', '{\"fineId\":42,\"from\":2000,\"to\":4000,\"triggerSessionId\":1,\"triggerYear\":2026,\"triggerMonth\":11}', NULL, '2026-12-01 08:13:09'),
(554, 1, 'fine.increase', 'fine', '43', '{\"fineId\":43,\"from\":2000,\"to\":4000,\"triggerSessionId\":1,\"triggerYear\":2026,\"triggerMonth\":11}', NULL, '2026-12-01 08:13:09'),
(555, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:16:53'),
(556, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:16:53'),
(557, 1, 'report.monthly', 'report', '2026', '{\"year\":2026,\"month\":8}', '::1', '2026-12-01 08:18:24'),
(558, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:20:49'),
(559, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:20:49'),
(560, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:27:40'),
(561, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:27:41'),
(562, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:30:46'),
(563, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:30:46'),
(564, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-01 08:49:36'),
(565, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 08:50:53'),
(566, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:50:53'),
(567, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 08:50:53'),
(568, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 09:06:57'),
(569, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 09:06:59'),
(570, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 09:09:46'),
(571, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 09:09:47'),
(572, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-01 09:22:53'),
(573, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 10:48:49'),
(574, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:49:10'),
(575, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:49:10'),
(576, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:49:57'),
(577, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:49:57'),
(578, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:52:46'),
(579, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:52:47'),
(580, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:53:25'),
(581, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:53:26'),
(582, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:53:31'),
(583, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:53:31'),
(584, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:55:59'),
(585, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:55:59'),
(586, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:40'),
(587, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:41'),
(588, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:50'),
(589, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:50'),
(590, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:54'),
(591, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:55'),
(592, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:58'),
(593, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:56:59'),
(594, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:59:00'),
(595, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 10:59:00'),
(596, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:04:11'),
(597, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:04:11'),
(598, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:04:14'),
(599, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:04:14'),
(600, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-01 11:17:01'),
(601, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 11:50:04'),
(602, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:52:00'),
(603, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:52:00'),
(604, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:52:10'),
(605, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:52:10'),
(606, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:54:36'),
(607, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:54:36'),
(608, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:58:18'),
(609, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 11:58:18'),
(610, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:00:49'),
(611, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:00:49'),
(612, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:06:24'),
(613, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:06:24'),
(614, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:08:41'),
(615, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:08:41'),
(616, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:09:55'),
(617, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:09:56'),
(618, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:19:10'),
(619, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:19:10'),
(620, 1, 'attendance.session.create', 'attendance_session', '34', '{\"year\":2025,\"month\":2}', '::1', '2026-12-01 12:23:27'),
(621, 1, 'attendance.records.save', 'attendance_session', '34', '{\"count\":16}', '::1', '2026-12-01 12:24:47'),
(622, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:25:26'),
(623, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 12:25:27'),
(624, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-01 12:25:31'),
(625, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 18:47:20'),
(626, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 18:47:26'),
(627, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 18:47:27'),
(628, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 18:49:26'),
(629, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 18:49:26'),
(630, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-01 19:01:04'),
(631, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 19:53:31'),
(632, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 20:04:55'),
(633, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 20:06:07'),
(634, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 20:06:08'),
(635, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 21:26:51'),
(636, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 21:26:54'),
(637, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-01 21:26:55'),
(638, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-01 21:56:50'),
(639, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 21:56:55'),
(640, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-01 22:19:25'),
(641, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 05:54:18'),
(642, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 06:28:23'),
(643, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 16:42:04'),
(644, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 16:42:51'),
(645, NULL, 'attendance.session.auto_finalize', 'attendance_session', '34', '{\"year\":2025,\"month\":2}', NULL, '2026-12-02 16:42:58'),
(646, 1, 'fine.create', 'fine', '44', '{\"memberId\":12,\"sessionId\":34,\"amount\":2000,\"year\":2025,\"month\":2}', NULL, '2026-12-02 16:43:05'),
(647, 1, 'fine.create', 'fine', '45', '{\"memberId\":15,\"sessionId\":34,\"amount\":2000,\"year\":2025,\"month\":2}', NULL, '2026-12-02 16:43:05'),
(648, 1, 'fine.create', 'fine', '46', '{\"memberId\":23,\"sessionId\":34,\"amount\":2000,\"year\":2025,\"month\":2}', NULL, '2026-12-02 16:43:06'),
(649, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":22,\"year\":2026,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-02 16:43:06'),
(650, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":33,\"year\":2026,\"month\":8,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-02 16:43:06'),
(651, 1, 'fine.increase', 'fine', '46', '{\"fineId\":46,\"from\":2000,\"to\":4000,\"triggerSessionId\":2,\"triggerYear\":2026,\"triggerMonth\":1}', NULL, '2026-12-02 16:43:07'),
(652, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 16:46:03'),
(653, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 16:46:04'),
(654, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 16:46:19'),
(655, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 16:49:04'),
(656, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 16:49:05'),
(657, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 16:49:28'),
(658, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 17:52:51'),
(659, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 17:53:14'),
(660, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 17:53:15'),
(661, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 17:54:07'),
(662, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-02 18:10:11'),
(663, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 18:49:53'),
(664, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 18:50:34'),
(665, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 18:50:35'),
(666, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 18:51:28'),
(667, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 18:52:47'),
(668, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 18:52:48'),
(669, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 18:52:59'),
(670, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 18:55:42'),
(671, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 18:55:43'),
(672, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 18:55:50'),
(673, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:20:14'),
(674, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:20:15'),
(675, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 19:20:56'),
(676, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:21:28'),
(677, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:23:00'),
(678, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:23:00'),
(679, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-02 19:33:21'),
(680, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-02 19:43:02'),
(681, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-02 19:43:02'),
(682, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":22,\"year\":2026,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-02 19:43:08'),
(683, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":33,\"year\":2026,\"month\":8,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-02 19:43:08'),
(684, 1, 'fine.reverse', 'fine', '37', '{\"fineId\":37,\"memberId\":12,\"amount\":\"4000.00\",\"reason\":\"Outstanding fines cap reached\"}', NULL, '2026-12-02 19:43:08'),
(685, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-02 19:52:22'),
(686, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:52:28'),
(687, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 19:52:29'),
(688, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 19:52:53'),
(689, 1, 'attendance.session.create', 'attendance_session', '35', '{\"year\":2025,\"month\":3}', '::1', '2026-12-02 19:54:39'),
(690, 1, 'attendance.records.save', 'attendance_session', '35', '{\"count\":16}', '::1', '2026-12-02 19:59:09'),
(691, 1, 'fine.payment.confirm', 'fine', '42', '{\"fineId\":42,\"memberId\":15,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-02 20:00:48'),
(692, 1, 'fine.payment.confirm', 'fine', '45', '{\"fineId\":45,\"memberId\":15,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-02 20:00:54'),
(693, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 20:01:54'),
(694, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-02 20:01:55'),
(695, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-02 20:02:20'),
(696, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-03 05:22:42'),
(697, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-03 05:22:51'),
(698, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-03 05:22:53'),
(699, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-03 05:24:10'),
(700, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-04 05:28:42'),
(701, NULL, 'attendance.session.auto_finalize', 'attendance_session', '35', '{\"year\":2025,\"month\":3}', NULL, '2026-12-04 05:28:52'),
(702, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:02'),
(703, 1, 'fine.create.skipped', 'attendance_record', '23', '{\"memberId\":23,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:21'),
(704, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:21'),
(705, 1, 'fine.create', 'fine', '55', '{\"memberId\":11,\"sessionId\":35,\"amount\":2000,\"year\":2025,\"month\":3}', NULL, '2026-12-04 05:29:21'),
(706, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":22,\"year\":2026,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:21'),
(707, NULL, 'attendance.session.auto_finalize', 'attendance_session', '35', '{\"year\":2025,\"month\":3}', NULL, '2026-12-04 05:29:24'),
(708, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:25'),
(709, 1, 'fine.create.skipped', 'attendance_record', '23', '{\"memberId\":23,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:25'),
(710, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:25'),
(711, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":22,\"year\":2026,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-04 05:29:25'),
(712, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-04 05:32:48'),
(713, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-04 05:32:49'),
(714, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-04 05:32:58'),
(715, 1, 'fine.payment.confirm', 'fine', '44', '{\"fineId\":44,\"memberId\":12,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-04 05:34:37'),
(716, 1, 'fine.reinstate', 'fine', '37', '{\"fineId\":37,\"amount\":\"2000.00\",\"reason\":\"Outstanding space after payment\"}', '::1', '2026-12-04 05:34:37'),
(717, 1, 'fine.payment.confirm', 'fine', '46', '{\"fineId\":46,\"memberId\":23,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-04 05:35:00'),
(718, 1, 'attendance.session.create', 'attendance_session', '36', '{\"year\":2025,\"month\":4}', '::1', '2026-12-04 05:36:51'),
(719, 1, 'attendance.records.save', 'attendance_session', '36', '{\"count\":16}', '::1', '2026-12-04 05:39:16'),
(720, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-04 05:39:49'),
(721, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-04 05:39:50'),
(722, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-04 05:39:54'),
(723, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-05 05:39:56'),
(724, NULL, 'attendance.session.auto_finalize', 'attendance_session', '36', '{\"year\":2025,\"month\":4}', NULL, '2026-12-05 05:39:58'),
(725, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-05 05:39:59'),
(726, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-05 05:40:01'),
(727, 1, 'fine.create.skipped', 'attendance_record', '11', '{\"memberId\":11,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-05 05:40:10'),
(728, 1, 'fine.create', 'fine', '68', '{\"memberId\":21,\"sessionId\":36,\"amount\":2000,\"year\":2025,\"month\":4}', NULL, '2026-12-05 05:40:13'),
(729, 1, 'fine.create', 'fine', '69', '{\"memberId\":14,\"sessionId\":36,\"amount\":2000,\"year\":2025,\"month\":4}', NULL, '2026-12-05 05:40:13'),
(730, 1, 'fine.create', 'fine', '70', '{\"memberId\":13,\"sessionId\":36,\"amount\":2000,\"year\":2025,\"month\":4}', NULL, '2026-12-05 05:40:13'),
(731, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":22,\"year\":2026,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-05 05:40:13'),
(732, 1, 'fine.payment.confirm', 'fine', '37', '{\"fineId\":37,\"memberId\":12,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-05 05:42:39'),
(733, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 05:44:22'),
(734, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 05:44:22'),
(735, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-05 05:44:27'),
(736, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-05 05:46:58'),
(737, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-12-05 05:47:44'),
(738, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 06:04:05'),
(739, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 06:04:06'),
(740, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-12-05 06:04:50'),
(741, 3, 'auth.login', 'user', '3', NULL, '::1', '2026-12-05 06:07:55'),
(742, 3, 'report.member', 'report', '2026', '{\"memberId\":17,\"year\":2026}', '::1', '2026-12-05 06:08:20'),
(743, 3, 'report.member', 'report', '2026', '{\"memberId\":17,\"year\":2026}', '::1', '2026-12-05 06:08:20'),
(744, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 06:08:48'),
(745, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 06:09:59'),
(746, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-05 06:09:59'),
(747, 3, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-05 06:10:11'),
(748, 3, 'auth.logout', 'user', '3', NULL, '::1', '2026-12-05 06:11:03'),
(749, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-05 06:11:10'),
(750, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-05 06:14:44'),
(751, 1, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-05 06:14:45'),
(752, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-05 06:25:13'),
(753, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-05 07:15:01'),
(754, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-05 07:15:17'),
(755, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-05 07:15:24'),
(756, 1, 'auth.profile.update', 'user', '1', '{\"changes\":{\"fullName\":\"Umuyobozi Mukuru\",\"email\":\"admin@nyakabaya.rw\",\"username\":\"admin\"}}', '::1', '2026-12-05 07:15:44'),
(757, 1, 'user.update', 'user', '1', '{\"changes\":{\"fullName\":\"Umuyobozi Mukuru\",\"email\":\"admin@nyakabaya.rw\",\"username\":\"admin\",\"roleId\":\"1\",\"isActive\":true,\"photoUpdated\":true}}', '::1', '2026-12-05 07:26:51'),
(758, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 03:12:56'),
(759, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:16:32'),
(760, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:16:32'),
(761, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"dark\",\"current_attendance_year\":\"2026\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-12-08 03:16:59'),
(762, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-08 03:18:17'),
(763, NULL, 'auth.login.failed', 'user', NULL, '{\"identifierHash\":\"5328669a66055d21a4724746f0bb2e4ffad532414a660fa92ff16363f265a0a6\"}', '::1', '2026-12-08 03:18:44'),
(764, 3, 'auth.login', 'user', '3', NULL, '::1', '2026-12-08 03:18:52'),
(765, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:23:19'),
(766, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:23:19'),
(767, 3, 'auth.logout', 'user', '3', NULL, '::1', '2026-12-08 03:23:58'),
(768, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 03:24:01'),
(769, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:24:01'),
(770, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:24:01'),
(771, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-08 03:24:25'),
(772, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-12-08 03:24:41'),
(773, 2, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-08 03:26:54'),
(774, 2, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-08 03:26:54'),
(775, 2, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-08 03:27:05'),
(776, 2, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-08 03:27:05'),
(777, 2, 'report.member', 'report', '2026', '{\"memberId\":24,\"year\":2026}', '::1', '2026-12-08 03:28:22'),
(778, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:28:39'),
(779, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:28:39'),
(780, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-08 03:28:53'),
(781, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-08 03:28:53'),
(782, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-08 03:28:59'),
(783, 2, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-08 03:28:59'),
(784, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:30:48'),
(785, 2, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:30:48'),
(786, 2, 'report.member', 'report', '2026', '{\"memberId\":12,\"year\":2026}', '::1', '2026-12-08 03:31:10'),
(787, 2, 'attendance.session.create', 'attendance_session', '37', '{\"year\":2025,\"month\":5}', '::1', '2026-12-08 03:33:27'),
(788, 2, 'attendance.records.save', 'attendance_session', '37', '{\"count\":16}', '::1', '2026-12-08 03:35:00'),
(789, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-12-08 03:35:15'),
(790, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 03:35:28'),
(791, 1, 'attendance.records.save', 'attendance_session', '37', '{\"count\":16}', '::1', '2026-12-08 03:35:44'),
(792, 1, 'attendance.records.save', 'attendance_session', '37', '{\"count\":16}', '::1', '2026-12-08 03:36:01'),
(793, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-08 03:36:33'),
(794, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-12-08 03:36:40'),
(795, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-12-08 03:36:48'),
(796, 3, 'auth.login', 'user', '3', NULL, '::1', '2026-12-08 03:37:12'),
(797, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:37:42'),
(798, 3, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 03:37:42'),
(799, 3, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-08 03:37:45'),
(800, 3, 'auth.logout', 'user', '3', NULL, '::1', '2026-12-08 03:38:29'),
(801, 2, 'auth.login', 'user', '2', NULL, '::1', '2026-12-08 03:38:32'),
(802, 2, 'auth.logout', 'user', '2', NULL, '::1', '2026-12-08 03:39:46'),
(803, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 03:39:58'),
(804, 1, 'fine.payment.confirm', 'fine', '69', '{\"fineId\":69,\"memberId\":14,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-08 03:40:20'),
(805, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 04:24:51'),
(806, 1, 'fine.create', 'fine', '78', '{\"memberId\":12,\"sessionId\":35,\"amount\":2000,\"year\":2025,\"month\":3}', '::1', '2026-12-08 04:26:10'),
(807, 1, 'fine.create.skipped', 'attendance_record', '11', '{\"memberId\":11,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', '::1', '2026-12-08 04:26:10'),
(808, 1, 'fine.process', 'fine', NULL, '{\"triggeredBy\":1}', '::1', '2026-12-08 04:26:11'),
(809, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 04:27:20'),
(810, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 04:27:20'),
(811, 1, 'auth.password.change', 'user', '1', NULL, '::1', '2026-12-08 04:30:46'),
(812, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 04:30:55'),
(813, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-08 04:31:03'),
(814, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 04:31:07'),
(815, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 05:00:59'),
(816, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 05:02:28'),
(817, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 05:02:28'),
(818, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 05:03:24'),
(819, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 05:03:24'),
(820, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-08 05:18:22'),
(821, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 05:33:18'),
(822, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 05:33:37'),
(823, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 06:06:57'),
(824, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 06:07:16'),
(825, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 06:07:17'),
(826, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 06:36:00'),
(827, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-08 06:36:00'),
(828, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 06:37:02'),
(829, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-08 06:37:03'),
(830, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-09 06:51:05'),
(831, NULL, 'attendance.session.auto_finalize', 'attendance_session', '37', '{\"year\":2025,\"month\":5}', NULL, '2026-12-09 06:51:07'),
(832, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":34,\"year\":2025,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:08'),
(833, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:10'),
(834, 1, 'fine.create.skipped', 'attendance_record', '11', '{\"memberId\":11,\"sessionId\":35,\"year\":2025,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:10'),
(835, 1, 'fine.create.skipped', 'attendance_record', '21', '{\"memberId\":21,\"sessionId\":36,\"year\":2025,\"month\":4,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:10'),
(836, 1, 'fine.create.skipped', 'attendance_record', '13', '{\"memberId\":13,\"sessionId\":36,\"year\":2025,\"month\":4,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:10'),
(837, 1, 'fine.create', 'fine', '90', '{\"memberId\":24,\"sessionId\":37,\"amount\":2000,\"year\":2025,\"month\":5}', NULL, '2026-12-09 06:51:10'),
(838, 1, 'fine.create.skipped', 'attendance_record', '13', '{\"memberId\":13,\"sessionId\":37,\"year\":2025,\"month\":5,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:10'),
(839, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":22,\"year\":2026,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-09 06:51:10'),
(840, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:53:07'),
(841, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:53:07'),
(842, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-09 06:53:14'),
(843, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:56:14'),
(844, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:56:14'),
(845, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-09 06:56:23'),
(846, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:58:13'),
(847, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:58:13'),
(848, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-09 06:58:18'),
(849, 1, 'fine.reset', 'fine', '1', '{\"resetId\":1,\"lastFineId\":90,\"fineCount\":14,\"outstanding\":\"20000.00\"}', '::1', '2026-12-09 06:58:56'),
(850, 1, 'fine.reset', 'fine', '2', '{\"resetId\":2,\"lastFineId\":90,\"fineCount\":14,\"outstanding\":\"20000.00\"}', '::1', '2026-12-09 06:59:24'),
(851, 1, 'fine.process', 'fine', NULL, '{\"triggeredBy\":1}', '::1', '2026-12-09 06:59:28'),
(852, 1, 'fine.process', 'fine', NULL, '{\"triggeredBy\":1}', '::1', '2026-12-09 06:59:30'),
(853, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:59:43'),
(854, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 06:59:43'),
(855, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-09 06:59:54'),
(856, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-09 07:00:28'),
(857, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-09 07:00:28'),
(858, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-09 07:00:35'),
(859, 1, 'report.member', 'report', '2026', '{\"memberId\":1,\"year\":2026}', '::1', '2026-12-09 07:00:35'),
(860, 1, 'attendance.session.create', 'attendance_session', '38', '{\"year\":2025,\"month\":6}', '::1', '2026-12-09 07:01:04'),
(861, 1, 'attendance.records.save', 'attendance_session', '38', '{\"count\":16}', '::1', '2026-12-09 07:02:38'),
(862, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 07:03:03'),
(863, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-09 07:03:03'),
(864, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-09 07:03:08'),
(865, NULL, 'attendance.session.auto_finalize', 'attendance_session', '38', '{\"year\":2025,\"month\":6}', NULL, '2026-12-10 07:02:54'),
(866, 1, 'fine.create', 'fine', '95', '{\"memberId\":16,\"sessionId\":38,\"amount\":2000,\"year\":2025,\"month\":6}', NULL, '2026-12-10 07:02:54'),
(867, 1, 'fine.create', 'fine', '96', '{\"memberId\":12,\"sessionId\":38,\"amount\":2000,\"year\":2025,\"month\":6}', NULL, '2026-12-10 07:02:54'),
(868, 1, 'fine.create', 'fine', '97', '{\"memberId\":15,\"sessionId\":38,\"amount\":2000,\"year\":2025,\"month\":6}', NULL, '2026-12-10 07:02:54'),
(869, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-10 07:03:07'),
(870, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-10 07:03:52'),
(871, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-10 07:03:53'),
(872, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-10 07:03:56'),
(873, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-10 07:04:10'),
(874, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-10 07:04:10'),
(875, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-10 07:04:10'),
(876, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-10 07:04:14'),
(877, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-10 07:04:15'),
(878, 1, 'attendance.session.create', 'attendance_session', '39', '{\"year\":2025,\"month\":7}', '::1', '2026-12-10 07:06:05'),
(879, 1, 'attendance.records.save', 'attendance_session', '39', '{\"count\":16}', '::1', '2026-12-10 07:07:12'),
(880, 1, 'fine.payment.confirm', 'fine', '96', '{\"fineId\":96,\"memberId\":12,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-10 07:07:40'),
(881, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-11 07:08:27'),
(882, NULL, 'attendance.session.auto_finalize', 'attendance_session', '39', '{\"year\":2025,\"month\":7}', NULL, '2026-12-11 07:08:29'),
(883, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-11 07:08:31'),
(884, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-11 07:08:41'),
(885, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":39,\"year\":2025,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-11 07:08:51'),
(886, NULL, 'attendance.session.auto_finalize', 'attendance_session', '39', '{\"year\":2025,\"month\":7}', NULL, '2026-12-11 07:08:57'),
(887, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-11 07:08:57'),
(888, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-11 07:08:57'),
(889, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":39,\"year\":2025,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-11 07:08:57'),
(890, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-11 07:09:50'),
(891, 1, 'fine.payment.confirm', 'fine', '95', '{\"fineId\":95,\"memberId\":16,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-11 07:10:19'),
(892, 1, 'fine.payment.confirm', 'fine', '97', '{\"fineId\":97,\"memberId\":15,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-11 07:10:27'),
(893, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-11 07:10:46'),
(894, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-11 07:10:47'),
(895, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-11 07:10:49'),
(896, 1, 'attendance.session.create', 'attendance_session', '40', '{\"year\":2024,\"month\":12}', '::1', '2026-12-11 07:11:54'),
(897, 1, 'attendance.records.save', 'attendance_session', '40', '{\"count\":16}', '::1', '2026-12-11 07:12:32'),
(898, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-11 07:12:36'),
(899, 1, 'report.annual', 'report', '2026', '{\"year\":2026}', '::1', '2026-12-11 07:12:36'),
(900, 1, 'report.annual', 'report', '2024', '{\"year\":2024}', '::1', '2026-12-11 07:12:40'),
(901, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"dark\",\"current_attendance_year\":\"2027\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-12-11 07:13:35'),
(902, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-12-11 07:13:41'),
(903, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-12-11 07:13:41'),
(904, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"dark\",\"current_attendance_year\":\"2028\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-12-11 07:14:39'),
(905, 1, 'attendance.session.create', 'attendance_session', '41', '{\"year\":2027,\"month\":12}', '::1', '2026-12-11 07:14:59'),
(906, 1, 'attendance.records.save', 'attendance_session', '41', '{\"count\":16}', '::1', '2026-12-11 07:15:31'),
(907, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-11 07:16:24'),
(908, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-11 07:16:24'),
(909, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-12-11 07:16:27'),
(910, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-12 07:17:04'),
(911, NULL, 'attendance.session.auto_finalize', 'attendance_session', '40', '{\"year\":2024,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(912, NULL, 'attendance.session.auto_finalize', 'attendance_session', '41', '{\"year\":2027,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(913, 1, 'fine.create', 'fine', '100', '{\"memberId\":16,\"sessionId\":40,\"amount\":2000,\"year\":2024,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(914, 1, 'fine.create', 'fine', '101', '{\"memberId\":12,\"sessionId\":40,\"amount\":2000,\"year\":2024,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(915, 1, 'fine.create', 'fine', '102', '{\"memberId\":15,\"sessionId\":40,\"amount\":2000,\"year\":2024,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(916, 1, 'fine.create', 'fine', '106', '{\"memberId\":15,\"sessionId\":39,\"amount\":2000,\"year\":2025,\"month\":7}', NULL, '2026-12-12 07:17:05'),
(917, 1, 'fine.create', 'fine', '107', '{\"memberId\":16,\"sessionId\":41,\"amount\":2000,\"year\":2027,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(918, 1, 'fine.create', 'fine', '108', '{\"memberId\":12,\"sessionId\":41,\"amount\":2000,\"year\":2027,\"month\":12}', NULL, '2026-12-12 07:17:05'),
(919, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":41,\"year\":2027,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-12 07:17:05'),
(920, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-12 07:17:06'),
(921, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-12 07:17:06'),
(922, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-12-12 07:17:12'),
(923, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-12 07:17:57'),
(924, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-12 07:18:37'),
(925, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-12 07:18:37'),
(926, 1, 'report.annual', 'report', '2027', '{\"year\":2027}', '::1', '2026-12-12 07:18:41'),
(927, 1, 'attendance.session.create', 'attendance_session', '42', '{\"year\":2028,\"month\":1}', '::1', '2026-12-12 07:21:12'),
(928, 1, 'attendance.records.save', 'attendance_session', '42', '{\"count\":16}', '::1', '2026-12-12 07:21:46'),
(929, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-12 07:21:57'),
(930, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-12 07:21:57'),
(931, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-13 07:22:46'),
(932, NULL, 'attendance.session.auto_finalize', 'attendance_session', '42', '{\"year\":2028,\"month\":1}', NULL, '2026-12-13 07:22:47'),
(933, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":40,\"year\":2024,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:47'),
(934, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":40,\"year\":2024,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:47'),
(935, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":40,\"year\":2024,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:48'),
(936, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:48'),
(937, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:48'),
(938, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":38,\"year\":2025,\"month\":6,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(939, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":39,\"year\":2025,\"month\":7,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(940, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":41,\"year\":2027,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(941, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":41,\"year\":2027,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(942, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":41,\"year\":2027,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(943, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":42,\"year\":2028,\"month\":1,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(944, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":42,\"year\":2028,\"month\":1,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-13 07:22:53'),
(945, 1, 'fine.create', 'fine', '109', '{\"memberId\":23,\"sessionId\":42,\"amount\":2000,\"year\":2028,\"month\":1}', NULL, '2026-12-13 07:22:56'),
(946, 1, 'fine.reverse', 'fine', '107', '{\"fineId\":107,\"memberId\":16,\"amount\":\"4000.00\",\"reason\":\"Outstanding fines cap reached\"}', NULL, '2026-12-13 07:22:58'),
(947, 1, 'fine.reverse', 'fine', '108', '{\"fineId\":108,\"memberId\":12,\"amount\":\"4000.00\",\"reason\":\"Outstanding fines cap reached\"}', NULL, '2026-12-13 07:22:58'),
(948, 1, 'fine.reverse', 'fine', '106', '{\"fineId\":106,\"memberId\":15,\"amount\":\"2000.00\",\"reason\":\"Outstanding fines cap reached\"}', NULL, '2026-12-13 07:22:58'),
(949, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 07:22:58'),
(950, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 07:22:59'),
(951, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-13 07:23:58'),
(952, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-13 07:40:29'),
(953, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-13 08:02:25'),
(954, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-13 23:15:48'),
(955, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-13 23:15:48'),
(956, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-13 23:16:02'),
(957, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 23:18:50'),
(958, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 23:18:50'),
(959, 1, 'report.annual', 'report', '2024', '{\"year\":2024}', '::1', '2026-12-13 23:18:59'),
(960, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-13 23:19:29'),
(961, 1, 'fine.reset', 'fine', '3', '{\"resetId\":3,\"lastFineId\":109,\"fineCount\":24,\"outstanding\":\"34000.00\"}', '::1', '2026-12-13 23:21:59');
INSERT INTO `audit_logs` (`id`, `user_id`, `action`, `entity_type`, `entity_id`, `details`, `ip_address`, `created_at`) VALUES
(962, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 23:27:32'),
(963, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 23:27:32'),
(964, 1, 'attendance.session.create', 'attendance_session', '43', '{\"year\":2028,\"month\":2}', '::1', '2026-12-13 23:28:00'),
(965, 1, 'attendance.records.save', 'attendance_session', '43', '{\"count\":16}', '::1', '2026-12-13 23:28:58'),
(966, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 23:29:21'),
(967, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-13 23:29:21'),
(968, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-14 23:31:52'),
(969, NULL, 'attendance.session.auto_finalize', 'attendance_session', '43', '{\"year\":2028,\"month\":2}', NULL, '2026-12-14 23:31:54'),
(970, 1, 'fine.create', 'fine', '110', '{\"memberId\":16,\"sessionId\":43,\"amount\":2000,\"year\":2028,\"month\":2}', NULL, '2026-12-14 23:31:56'),
(971, 1, 'fine.create', 'fine', '111', '{\"memberId\":12,\"sessionId\":43,\"amount\":2000,\"year\":2028,\"month\":2}', NULL, '2026-12-14 23:32:03'),
(972, 1, 'fine.create', 'fine', '112', '{\"memberId\":15,\"sessionId\":43,\"amount\":2000,\"year\":2028,\"month\":2}', NULL, '2026-12-14 23:32:05'),
(973, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-14 23:32:05'),
(974, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-14 23:32:12'),
(975, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-14 23:32:55'),
(976, 1, 'fine.payment.confirm', 'fine', '112', '{\"fineId\":112,\"memberId\":15,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-14 23:33:12'),
(977, 1, 'attendance.session.create', 'attendance_session', '44', '{\"year\":2028,\"month\":3}', '::1', '2026-12-14 23:33:52'),
(978, 1, 'attendance.records.save', 'attendance_session', '44', '{\"count\":16}', '::1', '2026-12-14 23:34:24'),
(979, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-14 23:35:33'),
(980, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-14 23:35:33'),
(981, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-15 23:38:41'),
(982, NULL, 'attendance.session.auto_finalize', 'attendance_session', '44', '{\"year\":2028,\"month\":3}', NULL, '2026-12-15 23:38:41'),
(983, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-15 23:38:41'),
(984, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-15 23:38:41'),
(985, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-15 23:38:43'),
(986, 1, 'fine.create', 'fine', '114', '{\"memberId\":15,\"sessionId\":44,\"amount\":2000,\"year\":2028,\"month\":3}', NULL, '2026-12-15 23:39:01'),
(987, NULL, 'attendance.session.auto_finalize', 'attendance_session', '44', '{\"year\":2028,\"month\":3}', NULL, '2026-12-15 23:39:06'),
(988, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-15 23:39:09'),
(989, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-15 23:39:09'),
(990, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-15 23:39:12'),
(991, 1, 'fine.payment.confirm', 'fine', '110', '{\"fineId\":110,\"memberId\":16,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-15 23:43:16'),
(992, 1, 'fine.payment.confirm', 'fine', '111', '{\"fineId\":111,\"memberId\":12,\"amount\":\"4000.00\",\"bulk\":true}', '::1', '2026-12-15 23:43:26'),
(993, 1, 'fine.payment.confirm', 'fine', '114', '{\"fineId\":114,\"memberId\":15,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-15 23:43:52'),
(994, 1, 'attendance.session.create', 'attendance_session', '45', '{\"year\":2028,\"month\":11}', '::1', '2026-12-15 23:44:37'),
(995, 1, 'attendance.records.save', 'attendance_session', '45', '{\"count\":16}', '::1', '2026-12-15 23:45:11'),
(996, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-15 23:45:22'),
(997, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-15 23:45:22'),
(998, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-16 23:45:51'),
(999, NULL, 'attendance.session.auto_finalize', 'attendance_session', '45', '{\"year\":2028,\"month\":11}', NULL, '2026-12-16 23:45:51'),
(1000, 1, 'fine.create', 'fine', '120', '{\"memberId\":12,\"sessionId\":44,\"amount\":2000,\"year\":2028,\"month\":3}', NULL, '2026-12-16 23:45:51'),
(1001, 1, 'fine.create', 'fine', '122', '{\"memberId\":16,\"sessionId\":45,\"amount\":2000,\"year\":2028,\"month\":11}', NULL, '2026-12-16 23:45:51'),
(1002, 1, 'fine.create', 'fine', '123', '{\"memberId\":12,\"sessionId\":45,\"amount\":2000,\"year\":2028,\"month\":11}', NULL, '2026-12-16 23:45:51'),
(1003, 1, 'fine.create', 'fine', '124', '{\"memberId\":15,\"sessionId\":45,\"amount\":2000,\"year\":2028,\"month\":11}', NULL, '2026-12-16 23:45:51'),
(1004, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-16 23:45:52'),
(1005, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-16 23:45:52'),
(1006, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-16 23:46:57'),
(1007, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-16 23:47:56'),
(1008, 1, 'report.annual', 'report', '2028', '{\"year\":2028}', '::1', '2026-12-16 23:47:56'),
(1009, 1, 'fine.payment.confirm', 'fine', '120', '{\"fineId\":120,\"memberId\":12,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-16 23:48:21'),
(1010, 1, 'fine.payment.confirm', 'fine', '123', '{\"fineId\":123,\"memberId\":12,\"amount\":\"2000.00\",\"bulk\":true}', '::1', '2026-12-16 23:48:21'),
(1011, 1, 'attendance.session.create', 'attendance_session', '46', '{\"year\":2028,\"month\":12}', '::1', '2026-12-16 23:49:19'),
(1012, 1, 'attendance.records.save', 'attendance_session', '46', '{\"count\":16}', '::1', '2026-12-16 23:49:42'),
(1013, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-17 00:07:09'),
(1014, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-17 23:53:56'),
(1015, NULL, 'attendance.session.auto_finalize', 'attendance_session', '46', '{\"year\":2028,\"month\":12}', NULL, '2026-12-17 23:53:57'),
(1016, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:53:57'),
(1017, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:53:57'),
(1018, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:31'),
(1019, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:31'),
(1020, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:31'),
(1021, 1, 'fine.create', 'fine', '128', '{\"memberId\":12,\"sessionId\":46,\"amount\":2000,\"year\":2028,\"month\":12}', NULL, '2026-12-17 23:54:31'),
(1022, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":46,\"year\":2028,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:31'),
(1023, NULL, 'attendance.session.auto_finalize', 'attendance_session', '46', '{\"year\":2028,\"month\":12}', NULL, '2026-12-17 23:54:31'),
(1024, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1025, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1026, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1027, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1028, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1029, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":46,\"year\":2028,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1030, NULL, 'attendance.session.auto_finalize', 'attendance_session', '46', '{\"year\":2028,\"month\":12}', NULL, '2026-12-17 23:54:32'),
(1031, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1032, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1033, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1034, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1035, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1036, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":46,\"year\":2028,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-17 23:54:32'),
(1037, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"dark\",\"current_attendance_year\":\"2029\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-12-17 23:59:32'),
(1038, 1, 'attendance.session.create', 'attendance_session', '47', '{\"year\":2029,\"month\":1}', '::1', '2026-12-18 00:00:02'),
(1039, 1, 'attendance.records.save', 'attendance_session', '47', '{\"count\":16}', '::1', '2026-12-18 00:00:27'),
(1040, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-18 00:00:34'),
(1041, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-18 00:00:34'),
(1042, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-19 00:01:40'),
(1043, NULL, 'attendance.session.auto_finalize', 'attendance_session', '47', '{\"year\":2029,\"month\":1}', NULL, '2026-12-19 00:01:40'),
(1044, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1045, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1046, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":43,\"year\":2028,\"month\":2,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1047, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1048, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":44,\"year\":2028,\"month\":3,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1049, 1, 'fine.create.skipped', 'attendance_record', '16', '{\"memberId\":16,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1050, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1051, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":45,\"year\":2028,\"month\":11,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1052, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":46,\"year\":2028,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1053, 1, 'fine.create.skipped', 'attendance_record', '15', '{\"memberId\":15,\"sessionId\":46,\"year\":2028,\"month\":12,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1054, 1, 'fine.create.skipped', 'attendance_record', '12', '{\"memberId\":12,\"sessionId\":47,\"year\":2029,\"month\":1,\"reason\":\"Outstanding fines already reached 4000 RWF\"}', NULL, '2026-12-19 00:01:40'),
(1055, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-19 00:02:04'),
(1056, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-19 00:02:45'),
(1057, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-19 00:02:45'),
(1058, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-19 00:08:01'),
(1059, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-19 00:08:01'),
(1060, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-19 00:13:45'),
(1061, 1, 'report.annual', 'report', '2029', '{\"year\":2029}', '::1', '2026-12-19 00:13:45'),
(1062, 1, 'auth.logout', 'user', '1', NULL, '::1', '2026-12-19 00:26:15'),
(1063, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-19 03:00:04'),
(1064, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-19 03:01:46'),
(1065, 1, 'auth.login', 'user', '1', NULL, '::1', '2026-12-19 03:28:36'),
(1066, 1, 'report.annual', 'report', '2024', '{\"year\":2024}', '::1', '2026-12-19 03:29:18'),
(1067, 1, 'report.annual', 'report', '2024', '{\"year\":2024}', '::1', '2026-12-19 03:29:18'),
(1068, 1, 'settings.update', 'system_settings', 'global', '{\"changes\":{\"system_name\":\"Umuryango wingobyi wa Nyakabaya Family Attendance Management System\",\"default_language\":\"en\",\"default_theme\":\"dark\",\"current_attendance_year\":\"2025\",\"allow_draft_attendance\":\"true\",\"require_notes_for_absence\":\"true\",\"allow_member_self_registration\":\"true\"}}', '::1', '2026-12-19 03:29:44'),
(1069, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-19 03:30:08'),
(1070, 1, 'report.annual', 'report', '2025', '{\"year\":2025}', '::1', '2026-12-19 03:30:09');

-- --------------------------------------------------------

--
-- Table structure for table `fine_adjustments`
--

CREATE TABLE `fine_adjustments` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fine_id` bigint(20) UNSIGNED NOT NULL,
  `type` enum('reversal','refund','reinstatement') COLLATE utf8mb4_unicode_ci NOT NULL,
  `previous_status` enum('unpaid','paid','reversed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL,
  `new_status` enum('unpaid','paid','reversed','refunded') COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `reason` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `actor_id` int(10) UNSIGNED NOT NULL,
  `approved_by` int(10) UNSIGNED DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `fine_increase_history`
--

CREATE TABLE `fine_increase_history` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fine_id` bigint(20) UNSIGNED NOT NULL,
  `increase_step` tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
  `from_amount` decimal(10,2) NOT NULL,
  `to_amount` decimal(10,2) NOT NULL,
  `trigger_session_id` int(10) UNSIGNED DEFAULT NULL,
  `deadline_session_id` int(10) UNSIGNED DEFAULT NULL,
  `deadline_year` smallint(5) UNSIGNED DEFAULT NULL,
  `deadline_month` tinyint(3) UNSIGNED DEFAULT NULL,
  `reversed_at` datetime DEFAULT NULL,
  `reversed_by` int(10) UNSIGNED DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp()
) ;

-- --------------------------------------------------------

--
-- Table structure for table `fine_payment_confirmations`
--

CREATE TABLE `fine_payment_confirmations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `fine_id` bigint(20) UNSIGNED NOT NULL,
  `confirmed_by` int(10) UNSIGNED NOT NULL,
  `confirmed_at` datetime NOT NULL DEFAULT current_timestamp(),
  `amount` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `fine_resets`
--

CREATE TABLE `fine_resets` (
  `id` int(10) UNSIGNED NOT NULL,
  `reset_by` int(10) UNSIGNED DEFAULT NULL,
  `reset_at` datetime NOT NULL DEFAULT current_timestamp(),
  `last_fine_id` bigint(20) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `members`
--

CREATE TABLE `members` (
  `id` int(10) UNSIGNED NOT NULL,
  `member_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `gender` enum('male','female','other') COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `photo_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('active','inactive') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `registered_at` datetime NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`id`, `name`, `description`, `created_at`) VALUES
(1, 'members.view', 'View family members', '2026-11-06 23:12:29'),
(2, 'members.create', 'Register family members', '2026-11-06 23:12:29'),
(3, 'members.update', 'Edit family members and their status', '2026-11-06 23:12:29'),
(4, 'attendance.view', 'View attendance sessions and records', '2026-11-06 23:12:29'),
(5, 'attendance.create', 'Create and update attendance sessions', '2026-11-06 23:12:29'),
(6, 'attendance.record', 'Record and edit attendance', '2026-11-06 23:12:29'),
(7, 'attendance.finalize', 'Finalize attendance sessions', '2026-11-06 23:12:29'),
(8, 'attendance.reopen', 'Reopen finalized attendance sessions', '2026-11-06 23:12:29'),
(9, 'reports.view', 'View attendance reports', '2026-11-06 23:12:29'),
(10, 'reports.export', 'Export and print attendance reports', '2026-11-06 23:12:29'),
(11, 'users.manage', 'Manage user accounts and roles', '2026-11-06 23:12:29'),
(12, 'audit.view', 'View audit logs', '2026-11-06 23:12:29'),
(13, 'settings.view', 'View system settings', '2026-11-06 23:12:29'),
(14, 'settings.manage', 'Change system settings', '2026-11-06 23:12:29'),
(15, 'fines.view', 'View absence fines and payment status', '2026-11-27 09:16:16'),
(16, 'fines.confirm', 'Confirm that a member has paid an absence fine', '2026-11-27 09:16:16');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(10) UNSIGNED NOT NULL,
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `description`, `created_at`) VALUES
(1, 'administrator', 'Full access to every feature of the system', '2026-11-06 23:12:29'),
(2, 'attendance_recorder', 'Can manage members and record attendance', '2026-11-06 23:12:29'),
(3, 'viewer', 'Read-only access to members and reports', '2026-11-06 23:12:29');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `role_id` int(10) UNSIGNED NOT NULL,
  `permission_id` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `role_permissions`
--

INSERT INTO `role_permissions` (`role_id`, `permission_id`) VALUES
(1, 1),
(1, 2),
(1, 3),
(1, 4),
(1, 5),
(1, 6),
(1, 7),
(1, 8),
(1, 9),
(1, 10),
(1, 11),
(1, 12),
(1, 13),
(1, 14),
(1, 15),
(1, 16),
(2, 1),
(2, 4),
(2, 5),
(2, 6),
(2, 9),
(2, 10),
(2, 15),
(3, 1),
(3, 4),
(3, 9),
(3, 15);

-- --------------------------------------------------------

--
-- Table structure for table `system_settings`
--

CREATE TABLE `system_settings` (
  `id` int(10) UNSIGNED NOT NULL,
  `setting_key` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `setting_value` text COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `system_settings`
--

INSERT INTO `system_settings` (`id`, `setting_key`, `setting_value`, `updated_at`) VALUES
(1, 'system_name', 'Umuryango wingobyi wa Nyakabaya Family Attendance Management System', '2026-11-21 20:42:49'),
(2, 'default_language', 'en', '2026-11-29 19:07:39'),
(3, 'default_theme', 'dark', '2026-12-08 03:16:59'),
(4, 'current_attendance_year', '2025', '2026-12-19 03:29:44'),
(5, 'allow_draft_attendance', 'true', '2026-11-06 23:12:30'),
(6, 'require_notes_for_absence', 'true', '2026-11-21 19:58:43'),
(7, 'allow_member_self_registration', 'true', '2026-11-21 19:58:43'),
(38, 'token_version:1', '40', '2026-12-19 00:26:14'),
(101, 'token_version:2', '7', '2026-12-08 03:39:46'),
(106, 'token_version:3', '4', '2026-12-08 03:38:29');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(10) UNSIGNED NOT NULL,
  `full_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_id` int(10) UNSIGNED NOT NULL,
  `photo_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `last_login_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `email`, `username`, `password_hash`, `role_id`, `photo_url`, `is_active`, `last_login_at`, `created_at`, `updated_at`) VALUES
(1, 'Umuyobozi Mukuru', 'admin@nyakabaya.rw', 'admin', '$2a$12$y6cA4CRxHYJORLkT7vtOM.C7VQAPzwS0CCgrnou1SxbPqATwiTI6y', 1, '/uploads/1796455610482-a2b50a47-a66b-45d0-bc7f-c049b7582855.png', 1, '2026-12-18 19:28:36', '2026-11-06 23:12:30', '2026-12-19 03:28:36'),
(2, 'isabwe Reponse', 'isabwereponse3@gmail.com', 'answer', '$2a$12$nlUvaILWxKbQAJGAOdd6H.s6hBm0FBWfJhgt81yQe.tzes3mhM7SK', 2, NULL, 1, '2026-12-07 19:38:32', '2026-11-29 18:14:06', '2026-12-08 03:38:32'),
(3, 'cyuzuzo desire', 'cyuzuzodesire@gmail.com', 'cyuzuzo', '$2a$12$S8H1TQdhh2pclDskBgZJ6uiVitC.MzQ3dBFTnIsi1SiDQUTpYz/bu', 3, NULL, 1, '2026-12-07 19:37:12', '2026-11-29 18:35:09', '2026-12-08 03:37:12');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `attendance_fines`
--
ALTER TABLE `attendance_fines`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_fines_member_session` (`member_id`,`session_id`),
  ADD KEY `idx_fines_status` (`status`),
  ADD KEY `idx_fines_session` (`session_id`),
  ADD KEY `idx_fines_member_status` (`member_id`,`status`),
  ADD KEY `fk_fines_created_by` (`created_by`),
  ADD KEY `fk_fines_confirmed_by` (`confirmed_by`),
  ADD KEY `fk_fines_reversed_by` (`reversed_by`),
  ADD KEY `idx_fines_deadline` (`deadline_session_id`),
  ADD KEY `fk_fines_increased_by` (`increased_by`);

--
-- Indexes for table `attendance_records`
--
ALTER TABLE `attendance_records`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_records_session_member` (`session_id`,`member_id`),
  ADD KEY `idx_records_member` (`member_id`),
  ADD KEY `idx_records_status` (`status`),
  ADD KEY `idx_records_recorded_by` (`recorded_by`),
  ADD KEY `idx_records_session_status` (`session_id`,`status`);

--
-- Indexes for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_sessions_year_month` (`year`,`month`),
  ADD KEY `idx_sessions_status` (`status`),
  ADD KEY `idx_sessions_year` (`year`),
  ADD KEY `fk_sessions_created_by` (`created_by`),
  ADD KEY `fk_sessions_finalized_by` (`finalized_by`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_user` (`user_id`),
  ADD KEY `idx_audit_entity` (`entity_type`,`entity_id`),
  ADD KEY `idx_audit_created` (`created_at`),
  ADD KEY `idx_audit_action` (`action`);

--
-- Indexes for table `fine_adjustments`
--
ALTER TABLE `fine_adjustments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_fine_adjustments_fine` (`fine_id`),
  ADD KEY `fk_fine_adjustments_user` (`actor_id`),
  ADD KEY `fk_fine_adjustments_approver` (`approved_by`);

--
-- Indexes for table `fine_increase_history`
--
ALTER TABLE `fine_increase_history`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_fine_increase_step` (`fine_id`,`increase_step`),
  ADD KEY `idx_fine_increases_fine` (`fine_id`),
  ADD KEY `idx_fine_increases_trigger` (`trigger_session_id`),
  ADD KEY `fk_fine_increases_deadline` (`deadline_session_id`),
  ADD KEY `fk_fine_increases_reversed_by` (`reversed_by`);

--
-- Indexes for table `fine_payment_confirmations`
--
ALTER TABLE `fine_payment_confirmations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_fine_payment_confirmation` (`fine_id`),
  ADD KEY `idx_fine_payments_confirmed_at` (`confirmed_at`),
  ADD KEY `fk_fine_payments_user` (`confirmed_by`);

--
-- Indexes for table `fine_resets`
--
ALTER TABLE `fine_resets`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_fine_resets_reset_at` (`reset_at`),
  ADD KEY `fk_fine_resets_user` (`reset_by`);

--
-- Indexes for table `members`
--
ALTER TABLE `members`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_members_code` (`member_code`),
  ADD UNIQUE KEY `uq_members_email` (`email`),
  ADD KEY `idx_members_name` (`first_name`,`last_name`),
  ADD KEY `idx_members_status` (`status`),
  ADD KEY `idx_members_phone` (`phone`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_permissions_name` (`name`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_roles_name` (`name`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`role_id`,`permission_id`),
  ADD KEY `idx_role_permissions_permission` (`permission_id`);

--
-- Indexes for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_settings_key` (`setting_key`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_users_email` (`email`),
  ADD UNIQUE KEY `uq_users_username` (`username`),
  ADD KEY `idx_users_role` (`role_id`),
  ADD KEY `idx_users_active` (`is_active`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `attendance_fines`
--
ALTER TABLE `attendance_fines`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attendance_records`
--
ALTER TABLE `attendance_records`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=1071;

--
-- AUTO_INCREMENT for table `fine_adjustments`
--
ALTER TABLE `fine_adjustments`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `fine_increase_history`
--
ALTER TABLE `fine_increase_history`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `fine_payment_confirmations`
--
ALTER TABLE `fine_payment_confirmations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `fine_resets`
--
ALTER TABLE `fine_resets`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `members`
--
ALTER TABLE `members`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=161;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=28;

--
-- AUTO_INCREMENT for table `system_settings`
--
ALTER TABLE `system_settings`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=199;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `attendance_fines`
--
ALTER TABLE `attendance_fines`
  ADD CONSTRAINT `fk_fines_confirmed_by` FOREIGN KEY (`confirmed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fines_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fines_deadline_session` FOREIGN KEY (`deadline_session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fines_increased_by` FOREIGN KEY (`increased_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fines_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fines_reversed_by` FOREIGN KEY (`reversed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fines_session` FOREIGN KEY (`session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `attendance_records`
--
ALTER TABLE `attendance_records`
  ADD CONSTRAINT `fk_records_member` FOREIGN KEY (`member_id`) REFERENCES `members` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_records_recorded_by` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_records_session` FOREIGN KEY (`session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD CONSTRAINT `fk_sessions_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_sessions_finalized_by` FOREIGN KEY (`finalized_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `fine_adjustments`
--
ALTER TABLE `fine_adjustments`
  ADD CONSTRAINT `fk_fine_adjustments_approver` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fine_adjustments_fine` FOREIGN KEY (`fine_id`) REFERENCES `attendance_fines` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fine_adjustments_user` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `fine_increase_history`
--
ALTER TABLE `fine_increase_history`
  ADD CONSTRAINT `fk_fine_increases_deadline` FOREIGN KEY (`deadline_session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fine_increases_fine` FOREIGN KEY (`fine_id`) REFERENCES `attendance_fines` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fine_increases_reversed_by` FOREIGN KEY (`reversed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fine_increases_trigger` FOREIGN KEY (`trigger_session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `fine_payment_confirmations`
--
ALTER TABLE `fine_payment_confirmations`
  ADD CONSTRAINT `fk_fine_payments_fine` FOREIGN KEY (`fine_id`) REFERENCES `attendance_fines` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_fine_payments_user` FOREIGN KEY (`confirmed_by`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `fine_resets`
--
ALTER TABLE `fine_resets`
  ADD CONSTRAINT `fk_fine_resets_user` FOREIGN KEY (`reset_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `fk_role_permissions_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
