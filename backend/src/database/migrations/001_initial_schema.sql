-- =====================================================================
-- MNA-IDM Database Schema & Initial Seeding (MariaDB 11.4+)
-- Institution: Mowlavi Nazir Ahmed Ideal Dakhil Madrasha
-- (মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা)
-- Phase 1 Production Release
-- Compatible with cPanel MariaDB 11.4.13, Linux x86_64
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. System Settings
CREATE TABLE IF NOT EXISTS `system_settings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `setting_key` VARCHAR(60) NOT NULL UNIQUE,
  `setting_value` TEXT NOT NULL,
  `category` VARCHAR(50) DEFAULT 'general',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Families
CREATE TABLE IF NOT EXISTS `families` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `family_code` VARCHAR(50) NOT NULL UNIQUE,
  `family_name` VARCHAR(150) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Academic Levels
CREATE TABLE IF NOT EXISTS `academic_levels` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name_en` VARCHAR(100) NOT NULL,
  `name_bn` VARCHAR(100) NOT NULL,
  `code` VARCHAR(30) NOT NULL UNIQUE,
  `description` TEXT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Teachers & Faculty
CREATE TABLE IF NOT EXISTS `teachers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `teacher_id` VARCHAR(50) NOT NULL UNIQUE,
  `full_name_en` VARCHAR(150) NOT NULL,
  `full_name_bn` VARCHAR(150) NOT NULL,
  `photo_url` VARCHAR(255) NULL,
  `phone` VARCHAR(30) NOT NULL,
  `email` VARCHAR(120) NULL,
  `address` TEXT NOT NULL,
  `qualifications` TEXT NOT NULL,
  `subject_specialization` VARCHAR(150) NOT NULL,
  `designation` VARCHAR(100) NOT NULL,
  `faculty_name` VARCHAR(100) NOT NULL,
  `joining_date` DATE NOT NULL,
  `employment_status` ENUM('active', 'inactive', 'on_leave', 'resigned') DEFAULT 'active',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_teachers_teacher_id` (`teacher_id`),
  INDEX `idx_teachers_name_en` (`full_name_en`),
  INDEX `idx_teachers_name_bn` (`full_name_bn`),
  INDEX `idx_teachers_status` (`employment_status`),
  INDEX `idx_teachers_faculty` (`faculty_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Classes
CREATE TABLE IF NOT EXISTS `classes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `class_code` VARCHAR(50) NOT NULL UNIQUE,
  `name_en` VARCHAR(100) NOT NULL,
  `name_bn` VARCHAR(100) NOT NULL,
  `academic_level_id` INT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `class_teacher_id` INT NULL,
  `classroom` VARCHAR(60) NULL,
  `capacity` INT DEFAULT 40,
  `status` ENUM('active', 'inactive') DEFAULT 'active',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_classes_level` FOREIGN KEY (`academic_level_id`) REFERENCES `academic_levels`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_classes_teacher` FOREIGN KEY (`class_teacher_id`) REFERENCES `teachers`(`id`) ON DELETE SET NULL,
  INDEX `idx_classes_year` (`academic_year`),
  INDEX `idx_classes_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Students
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` VARCHAR(50) NOT NULL UNIQUE,
  `family_id` INT NULL,
  `full_name_en` VARCHAR(150) NOT NULL,
  `full_name_bn` VARCHAR(150) NOT NULL,
  `photo_url` VARCHAR(255) NULL,
  `date_of_birth` DATE NOT NULL,
  `gender` ENUM('male', 'female', 'other') NOT NULL,
  `admission_date` DATE NOT NULL,
  `current_status` ENUM('active', 'inactive', 'graduated', 'left', 'suspended') DEFAULT 'active',
  `current_class_id` INT NULL,
  `present_address` TEXT NOT NULL,
  `permanent_address` TEXT NULL,
  `blood_group` VARCHAR(10) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_students_family` FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_students_class` FOREIGN KEY (`current_class_id`) REFERENCES `classes`(`id`) ON DELETE SET NULL,
  INDEX `idx_students_student_id` (`student_id`),
  INDEX `idx_students_name_en` (`full_name_en`),
  INDEX `idx_students_name_bn` (`full_name_bn`),
  INDEX `idx_students_status` (`current_status`),
  INDEX `idx_students_class` (`current_class_id`),
  INDEX `idx_students_family` (`family_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Parents / Guardians
CREATE TABLE IF NOT EXISTS `guardians` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `family_id` INT NULL,
  `full_name_en` VARCHAR(150) NOT NULL,
  `full_name_bn` VARCHAR(150) NULL,
  `relationship` VARCHAR(50) NOT NULL,
  `phone_primary` VARCHAR(30) NOT NULL,
  `phone_secondary` VARCHAR(30) NULL,
  `email` VARCHAR(120) NULL,
  `occupation` VARCHAR(100) NULL,
  `address` TEXT NULL,
  `is_primary_contact` TINYINT(1) DEFAULT 0,
  `is_emergency_contact` TINYINT(1) DEFAULT 0,
  `emergency_priority` ENUM('none', 'primary', 'secondary') DEFAULT 'none',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_guardians_family` FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON DELETE SET NULL,
  INDEX `idx_guardians_phone` (`phone_primary`),
  INDEX `idx_guardians_family` (`family_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Student-Guardian Junction
CREATE TABLE IF NOT EXISTS `student_guardians` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `guardian_id` INT NOT NULL,
  `is_primary` TINYINT(1) DEFAULT 0,
  `is_emergency` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sg_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sg_guardian` FOREIGN KEY (`guardian_id`) REFERENCES `guardians`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `uk_student_guardian` (`student_id`, `guardian_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Subjects
CREATE TABLE IF NOT EXISTS `subjects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `subject_id_code` VARCHAR(50) NOT NULL UNIQUE,
  `name_en` VARCHAR(120) NOT NULL,
  `name_bn` VARCHAR(120) NOT NULL,
  `subject_code` VARCHAR(30) NOT NULL,
  `class_id` INT NULL,
  `assigned_teacher_id` INT NULL,
  `subject_type` ENUM('core', 'elective', 'madrasah_specific', 'general') DEFAULT 'core',
  `status` ENUM('active', 'inactive') DEFAULT 'active',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_subjects_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_subjects_teacher` FOREIGN KEY (`assigned_teacher_id`) REFERENCES `teachers`(`id`) ON DELETE SET NULL,
  INDEX `idx_subjects_code` (`subject_code`),
  INDEX `idx_subjects_class` (`class_id`),
  INDEX `idx_subjects_teacher` (`assigned_teacher_id`),
  INDEX `idx_subjects_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Teacher Class Assignments (Multi-Class & Role mapping)
CREATE TABLE IF NOT EXISTS `teacher_class_assignments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `teacher_id` INT NOT NULL,
  `class_id` INT NOT NULL,
  `role` ENUM('class_teacher', 'subject_teacher', 'assistant_teacher') DEFAULT 'subject_teacher',
  `academic_year` VARCHAR(20) NOT NULL DEFAULT '2026',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tca_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tca_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE,
  UNIQUE KEY `uk_teacher_class_year` (`teacher_id`, `class_id`, `academic_year`),
  INDEX `idx_tca_teacher` (`teacher_id`),
  INDEX `idx_tca_class` (`class_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Class Schedule
CREATE TABLE IF NOT EXISTS `class_schedules` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `schedule_id_code` VARCHAR(50) NOT NULL UNIQUE,
  `class_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `teacher_id` INT NOT NULL,
  `day_of_week` ENUM('saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday') NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `room_location` VARCHAR(100) NULL,
  `academic_session` VARCHAR(30) NOT NULL,
  `effective_start_date` DATE NULL,
  `effective_end_date` DATE NULL,
  `schedule_status` ENUM('active', 'inactive', 'cancelled') DEFAULT 'active',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_schedule_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_schedule_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_schedule_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE RESTRICT,
  INDEX `idx_schedule_class_day` (`class_id`, `day_of_week`),
  INDEX `idx_schedule_teacher_day` (`teacher_id`, `day_of_week`),
  INDEX `idx_schedule_status` (`schedule_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Student Assessments
CREATE TABLE IF NOT EXISTS `student_assessments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `class_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `teacher_id` INT NULL,
  `term` ENUM('first_term', 'second_term', 'midterm', 'final_exam', 'monthly_quiz') NOT NULL,
  `assessment_type` ENUM('quiz', 'exam', 'practical', 'oral_hifz') NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `assessment_name` VARCHAR(100) NOT NULL,
  `max_marks` DECIMAL(5,2) NOT NULL DEFAULT 100.00,
  `obtained_marks` DECIMAL(5,2) NOT NULL,
  `grade` VARCHAR(10) NULL,
  `assessment_date` DATE NOT NULL,
  `remarks` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_assess_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assess_class` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assess_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assess_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE SET NULL,
  INDEX `idx_assess_student` (`student_id`),
  INDEX `idx_assess_subject` (`subject_id`),
  INDEX `idx_assess_term` (`term`, `academic_year`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Student Certificates
CREATE TABLE IF NOT EXISTS `student_certificates` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `certificate_type` VARCHAR(100) NULL,
  `issue_date` DATE NULL,
  `issuing_authority` VARCHAR(150) NULL,
  `file_url` VARCHAR(255) NOT NULL,
  `file_name` VARCHAR(150) NOT NULL,
  `file_size` INT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sc_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Student Disciplinary Actions
CREATE TABLE IF NOT EXISTS `student_disciplinary_actions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `action_date` DATE NOT NULL,
  `incident_description` TEXT NOT NULL,
  `action_taken` VARCHAR(200) NOT NULL,
  `punishment_status` ENUM('pending', 'resolved', 'escalated') DEFAULT 'resolved',
  `action_taken_by` VARCHAR(150) NOT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sda_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Teacher Certificates
CREATE TABLE IF NOT EXISTS `teacher_certificates` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `teacher_id` INT NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `certificate_type` VARCHAR(100) NULL,
  `issue_date` DATE NULL,
  `issuing_authority` VARCHAR(150) NULL,
  `file_url` VARCHAR(255) NOT NULL,
  `file_name` VARCHAR(150) NOT NULL,
  `file_size` INT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tc_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Teacher Disciplinary Actions
CREATE TABLE IF NOT EXISTS `teacher_disciplinary_actions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `teacher_id` INT NOT NULL,
  `action_date` DATE NOT NULL,
  `incident_description` TEXT NOT NULL,
  `action_taken` VARCHAR(200) NOT NULL,
  `action_taken_by` VARCHAR(150) NOT NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_tda_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Users
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(60) NOT NULL UNIQUE,
  `email` VARCHAR(120) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin', 'admin', 'teacher', 'staff', 'student_guardian') NOT NULL DEFAULT 'staff',
  `teacher_id` INT NULL,
  `student_id` INT NULL,
  `full_name_en` VARCHAR(150) NOT NULL,
  `full_name_bn` VARCHAR(150) NULL,
  `phone` VARCHAR(30) NULL,
  `avatar_url` VARCHAR(255) NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `last_login_at` DATETIME NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_users_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE SET NULL,
  INDEX `idx_users_role` (`role`),
  INDEX `idx_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Audit Logs
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT NULL,
  `username` VARCHAR(60) NULL,
  `action` VARCHAR(50) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` VARCHAR(50) NULL,
  `details` JSON NULL,
  `ip_address` VARCHAR(50) NULL,
  `user_agent` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_audit_logs_created` (`created_at`),
  INDEX `idx_audit_logs_entity` (`entity_type`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- INITIAL SEEDING DATA
-- =====================================================================

-- Academic Levels
INSERT INTO `academic_levels` (`id`, `name_en`, `name_bn`, `code`, `description`, `is_active`) VALUES
(1, 'Ebtedayee (Primary)', 'ইবতেদায়ী (প্রাথমিক)', 'EBT', 'Class 1 to Class 5', 1),
(2, 'Dakhil (Secondary)', 'দাখিল (মাধ্যমিক)', 'DAK', 'Class 6 to Class 10', 1),
(3, 'Tahfizul Quran (Hifz)', 'তাহফীজুল কুরআন (হিফজ)', 'HIFZ', 'Full Quran Memorization', 1),
(4, 'Nazera Quran', 'নাজেরা কুরআন', 'NAZ', 'Quran Recitation & Tajweed foundation', 1)
ON DUPLICATE KEY UPDATE `name_en` = VALUES(`name_en`);

-- System Settings
INSERT INTO `system_settings` (`id`, `setting_key`, `setting_value`, `category`) VALUES
(1, 'institution_name_en', 'Mowlavi Nazir Ahmed Ideal Dakhil Madrasha', 'general'),
(2, 'institution_name_bn', 'মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা', 'general'),
(3, 'institution_code', 'MNA-IDM', 'general'),
(4, 'eiin_number', '131835', 'general'),
(5, 'madrassa_type', 'Dakhil (Co-education & Hifz Branch)', 'general'),
(6, 'academic_session_current', '2026', 'academic'),
(7, 'default_language', 'bn', 'localization'),
(8, 'date_format', 'DD/MM/YYYY', 'localization'),
(9, 'time_format', '12h', 'localization')
ON DUPLICATE KEY UPDATE `setting_value` = VALUES(`setting_value`);

-- Teachers
INSERT INTO `teachers` (`id`, `teacher_id`, `full_name_en`, `full_name_bn`, `phone`, `email`, `address`, `qualifications`, `subject_specialization`, `designation`, `faculty_name`, `joining_date`, `employment_status`, `notes`) VALUES
(1, 'MNA-T-2020-0001', 'Mowlana Abdul Halim', 'মাওলানা আব্দুল হালিম', '01711223344', 'abdul.halim@mna-idm.edu.bd', 'Madrasha Staff Quarters, Road 4, Campus Area', 'Dawra-e-Hadith (Kamil), M.A. in Islamic Studies', 'Hadith Sharif & Fiqh', 'Senior Head Mowlana & Vice Principal', 'Department of Arabic & Islamic Studies', '2020-01-05', 'active', 'Lead researcher on Islamic Jurisprudence.'),
(2, 'MNA-T-2021-0002', 'Hafez Qari Nurul Islam', 'হাফেজ ক্বারী নুরুল ইসলাম', '01819876543', 'nurul.islam@mna-idm.edu.bd', 'House 12, Ideal Colony, Madrasha Road', 'Hafiz-ul-Quran, Sanad in 10 Qira\'at, Kamil (Qirat)', 'Hifzul Quran & Tajweed', 'Chief Hifz Preceptor (Hafiz-e-Kabir)', 'Faculty of Tahfizul Quran', '2021-03-10', 'active', 'Over 15 years experience mentoring national Qirat winners.'),
(3, 'MNA-T-2022-0003', 'Mowlana Mohammad Shamsul Huda', 'মাওলানা মোহাম্মদ শামসুল হুদা', '01912345678', 'shamsul.huda@mna-idm.edu.bd', 'Village: Uttarpara, Post: Madrasha Gate', 'Kamil (Hadith), B.A. (Hons) in Arabic Language & Literature', 'Arabic Grammar, Sarf & Nahu', 'Senior Arabic Lecturer', 'Department of Arabic & Islamic Studies', '2022-02-01', 'active', 'Expert in communicative Arabic.'),
(4, 'MNA-T-2022-0004', 'Mr. Rafiqul Hasan', 'জনাব রফিকুল হাসান', '01671122334', 'rafiqul.hasan@mna-idm.edu.bd', 'Flat 4B, Green View Apt, Shantibag', 'B.Sc (Hons), M.Sc in Mathematics, B.Ed', 'General Mathematics & Higher Math', 'Senior Science & Math Teacher', 'Department of General Education', '2022-04-15', 'active', 'Lead instructor for Dakhil Math Board Exams.'),
(5, 'MNA-T-2023-0005', 'Ms. Fahmida Sultana', 'মিসেস ফাহমিদা সুলতানা', '01552233445', 'fahmida.sultana@mna-idm.edu.bd', 'B-24, Teacher Residence, Madrasha Complex', 'B.A. (Hons), M.A. in English Literature', 'English 1st & 2nd Paper', 'Lecturer in English Language', 'Department of General Education', '2023-01-10', 'active', 'Directs the Madrasah English Debating Club.')
ON DUPLICATE KEY UPDATE `full_name_en` = VALUES(`full_name_en`);

-- Classes
INSERT INTO `classes` (`id`, `class_code`, `name_en`, `name_bn`, `academic_level_id`, `academic_year`, `class_teacher_id`, `classroom`, `capacity`, `status`, `notes`) VALUES
(1, 'CLS-HIFZ-01', 'Tahfizul Quran Group A', 'তাহফীজুল কুরআন (গ্রুপ ক)', 3, '2026', 2, 'Darul Quran Hall 101', 35, 'active', 'Advanced Quran memorization section.'),
(2, 'CLS-NAZ-01', 'Nazera Section A', 'নাজেরা বিভাগ (ক)', 4, '2026', 2, 'Room 102, Ground Floor', 40, 'active', 'Tajweed and Quran fluency foundation.'),
(3, 'CLS-DAK-09', 'Dakhil Class 9 (Science & General)', 'দাখিল ৯ম শ্রেণি', 2, '2026', 4, 'Academic Building Room 301', 45, 'active', 'Pre-Board Examination batch.'),
(4, 'CLS-DAK-10', 'Dakhil Class 10 (Board Candidate)', 'দাখিল ১০ম শ্রেণি (পরীক্ষার্থী)', 2, '2026', 1, 'Academic Building Room 302', 45, 'active', 'Dakhil Board Examination batch.'),
(5, 'CLS-EBT-05', 'Ebtedayee Class 5', 'ইবতেদায়ী ৫ম শ্রেণি', 1, '2026', 3, 'Primary Block Room 201', 40, 'active', 'Primary Completion Level.')
ON DUPLICATE KEY UPDATE `name_en` = VALUES(`name_en`);

-- Subjects
INSERT INTO `subjects` (`id`, `subject_id_code`, `name_en`, `name_bn`, `subject_code`, `class_id`, `assigned_teacher_id`, `subject_type`, `status`, `notes`) VALUES
(1, 'SUB-HIFZ-001', 'Quran Memorization & Revision (Dhor)', 'হিফজ ও পুনরাবৃত্তি (দোড়)', 'HIFZ-001', 1, 2, 'madrasah_specific', 'active', 'Sabak, Sabki, and Amokhta evaluation.'),
(2, 'SUB-HIFZ-002', 'Hifz Tajweed & Makhraj Rules', 'হিফজ তাজবীদ ও মাখরাজ', 'HIFZ-002', 1, 2, 'madrasah_specific', 'active', 'Pronunciation and rules of recitation.'),
(3, 'SUB-HIFZ-003', 'Daily Sunnah & Masayil', 'দৈনন্দিন সুন্নত ও মাসআলা', 'HIFZ-003', 1, 1, 'core', 'active', 'Fundamental rulings and prophetic manners.'),
(4, 'SUB-NAZ-001', 'Quran Nazera Tilawat', 'কুরআন নাজেরা তিলাওয়াত', 'NAZ-001', 2, 2, 'madrasah_specific', 'active', 'Fluent sight-reading of the Holy Quran.'),
(5, 'SUB-NAZ-002', 'Elementary Noorani Qaida & Tajweed', 'নূরানী কায়দা ও তাজবীদ শিক্ষা', 'NAZ-002', 2, 3, 'madrasah_specific', 'active', 'Letter recognition and phonetic rules.'),
(6, 'SUB-QUR-101', 'Quran Mazid & Tajweed', 'কুরআন মাজীদ ও তাজবীদ', 'QUR-101', 3, 2, 'core', 'active', 'Compulsory core subject with practical oral recitation.'),
(7, 'SUB-HAD-102', 'Hadith Sharif & Usulul Hadith', 'হাদীস শরীফ ও উসূলে হাদীস', 'HAD-102', 3, 1, 'core', 'active', 'Selected selections from Mishkat al-Masabih.'),
(8, 'SUB-ARB-103', 'Arabic 1st Paper (Adab & Qawaid)', 'আরবি ১ম পত্র (সাহিত্য ও ব্যাকরণ)', 'ARB-103', 3, 3, 'madrasah_specific', 'active', 'Classical Arabic prose, poetry and morphology.'),
(9, 'SUB-MTH-104', 'General Mathematics', 'সাধারণ গণিত', 'MTH-104', 3, 4, 'general', 'active', 'National curriculum board mathematics.'),
(10, 'SUB-ENG-105', 'English (Communicative & Grammar)', 'ইংরেজি', 'ENG-105', 3, 5, 'general', 'active', 'Reading, writing and conversational English.'),
(11, 'SUB-FIQ-106', 'Al-Fiqh 1st Paper (Kuduri)', 'আল-ফিকহ ১ম পত্র (কুদূরী)', 'FIQ-106', 3, 1, 'madrasah_specific', 'active', 'Islamic jurisprudence and Hanafi law.'),
(12, 'SUB-QUR-201', 'Quran Mazid & Tafsir (Jalalayn)', 'কুরআন মাজীদ ও তাফসীর (জালালাইন)', 'QUR-201', 4, 1, 'core', 'active', 'Tafsir study for board candidates.'),
(13, 'SUB-ARB-202', 'Arabic 2nd Paper (Insha & Nahw)', 'আরবি ২য় পত্র (ইনশা ও নাহু)', 'ARB-202', 4, 3, 'madrasah_specific', 'active', 'Arabic essay writing and advanced grammar.'),
(14, 'SUB-MTH-203', 'Higher Mathematics', 'উচ্চতর গণিত', 'MTH-203', 4, 4, 'elective', 'active', 'Geometry, calculus and coordinate math.'),
(15, 'SUB-ENG-204', 'English 2nd Paper', 'ইংরেজি ২য় পত্র', 'ENG-204', 4, 5, 'general', 'active', 'Applied grammar and composition.'),
(16, 'SUB-EBT-301', 'Quran & Tajweed (Ebtedayee)', 'কুরআন ও তাজবীদ (ইবতেদায়ী)', 'EBT-301', 5, 3, 'core', 'active', 'Primary completion Quran syllabus.'),
(17, 'SUB-EBT-302', 'Elementary Mathematics', 'প্রাথমিক গণিত', 'EBT-302', 5, 4, 'general', 'active', 'Primary Board Mathematics.'),
(18, 'SUB-EBT-303', 'Elementary English', 'প্রাথমিক ইংরেজি', 'EBT-303', 5, 5, 'general', 'active', 'Ebtedayee board English.')
ON DUPLICATE KEY UPDATE `name_en` = VALUES(`name_en`);

-- Teacher Class Assignments
INSERT INTO `teacher_class_assignments` (`id`, `teacher_id`, `class_id`, `role`, `academic_year`) VALUES
(1, 1, 4, 'class_teacher', '2026'),
(2, 1, 3, 'subject_teacher', '2026'),
(3, 1, 1, 'subject_teacher', '2026'),
(4, 2, 1, 'class_teacher', '2026'),
(5, 2, 2, 'class_teacher', '2026'),
(6, 2, 3, 'subject_teacher', '2026'),
(7, 3, 5, 'class_teacher', '2026'),
(8, 3, 4, 'subject_teacher', '2026'),
(9, 3, 3, 'subject_teacher', '2026'),
(10, 3, 2, 'subject_teacher', '2026'),
(11, 4, 3, 'class_teacher', '2026'),
(12, 4, 4, 'subject_teacher', '2026'),
(13, 4, 5, 'subject_teacher', '2026'),
(14, 5, 3, 'subject_teacher', '2026'),
(15, 5, 4, 'subject_teacher', '2026'),
(16, 5, 5, 'subject_teacher', '2026')
ON DUPLICATE KEY UPDATE `role` = VALUES(`role`);

-- Families
INSERT INTO `families` (`id`, `family_code`, `family_name`, `notes`) VALUES
(1, 'MNA-FAM-0001', 'Khan Family (Mohammadpur)', 'Two siblings enrolled in Madrasah (Hifz & Dakhil 9th).'),
(2, 'MNA-FAM-0002', 'Chowdhury Family (Tejgaon)', 'Active member of Madrasha Guardian Committee.'),
(3, 'MNA-FAM-0003', 'Ahmed Family (Dhanmondi)', 'Primary guardian residing abroad; uncle is local emergency contact.')
ON DUPLICATE KEY UPDATE `family_code` = VALUES(`family_code`);

-- Guardians
INSERT INTO `guardians` (`id`, `family_id`, `full_name_en`, `full_name_bn`, `relationship`, `phone_primary`, `phone_secondary`, `email`, `occupation`, `address`, `is_primary_contact`, `is_emergency_contact`, `emergency_priority`) VALUES
(1, 1, 'Alhaj Mohammad Rafiqul Khan', 'আলহাজ্ব মোহাম্মদ রফিকুল খান', 'Father', '01715566778', '01815566778', 'rafiqul.khan@example.com', 'Business & Textile Exporter', 'House 45, Road 7, Mohammadpur, Dhaka', 1, 1, 'primary'),
(2, 1, 'Begum Rokeya Khan', 'বেগম রোকেয়া খান', 'Mother', '01915566778', NULL, 'rokeya.khan@example.com', 'Homemaker', 'House 45, Road 7, Mohammadpur, Dhaka', 0, 1, 'secondary'),
(3, 2, 'Advocate Shamsul Chowdhury', 'এডভোকেট শামসুল চৌধুরী', 'Father', '01712233990', '01612233990', 'shamsul.law@example.com', 'High Court Advocate', '22/A Green Road, Farmgate, Dhaka', 1, 1, 'primary'),
(4, 3, 'Mowlana Tariq Ahmed', 'মাওলানা তারিক আহমেদ', 'Uncle (Local Guardian)', '01814455667', NULL, 'tariq.ahmed@example.com', 'Islamic Scholar & Educator', '14 Lake Circus, Kalabagan, Dhaka', 1, 1, 'primary')
ON DUPLICATE KEY UPDATE `full_name_en` = VALUES(`full_name_en`);

-- Students
INSERT INTO `students` (`id`, `student_id`, `family_id`, `full_name_en`, `full_name_bn`, `photo_url`, `date_of_birth`, `gender`, `admission_date`, `current_status`, `current_class_id`, `present_address`, `permanent_address`, `blood_group`, `notes`) VALUES
(1, 'MNA-S-2026-0001', 1, 'Abdullah Al-Mahmud Khan', 'আবদুল্লাহ আল-মাহমুদ খান', NULL, '2011-05-14', 'male', '2024-01-01', 'active', 3, 'House 45, Road 7, Mohammadpur, Dhaka-1207', 'Village: Madhupur, Thana: Daudkandi, District: Cumilla', 'A+', 'Consistent top scorer in Quran recitation and math.'),
(2, 'MNA-S-2026-0002', 1, 'Abdur Rahman Khan', 'আবদুর রহমান খান', NULL, '2014-08-22', 'male', '2025-01-05', 'active', 1, 'House 45, Road 7, Mohammadpur, Dhaka-1207', 'Village: Madhupur, Thana: Daudkandi, District: Cumilla', 'O+', 'Memorized 18 Paras of the Holy Quran.'),
(3, 'MNA-S-2026-0003', 2, 'Fatima Zohra Chowdhury', 'ফাতিমা জোহরা চৌধুরী', NULL, '2010-11-02', 'female', '2023-01-02', 'active', 3, '22/A Green Road, Farmgate, Dhaka', 'Village: Gopalpur, District: Tangail', 'B+', 'First prize winner in National Dakhil English Essay Contest.'),
(4, 'MNA-S-2026-0004', 3, 'Hasan Al-Banna', 'হাসান আল-বান্না', NULL, '2015-03-19', 'male', '2025-01-10', 'active', 2, '14 Lake Circus, Kalabagan, Dhaka', 'Village: Chhagalnaiya, District: Feni', 'AB+', 'Excellent Tajweed and Makhraj articulation.'),
(5, 'MNA-S-2026-0005', NULL, 'Zubair Ibn Awwam', 'জুবায়ের ইবনে আউয়াম', NULL, '2009-09-12', 'male', '2022-01-05', 'active', 4, 'Madrasha Residential Hostel, Room 302', 'Village: Mirzapur, District: Bogura', 'O+', 'Class Representative for Dakhil 10th batch.')
ON DUPLICATE KEY UPDATE `full_name_en` = VALUES(`full_name_en`);

-- Student Guardians Junction
INSERT INTO `student_guardians` (`id`, `student_id`, `guardian_id`, `is_primary`, `is_emergency`) VALUES
(1, 1, 1, 1, 1),
(2, 1, 2, 0, 1),
(3, 2, 1, 1, 1),
(4, 3, 3, 1, 1),
(5, 4, 4, 1, 1)
ON DUPLICATE KEY UPDATE `is_primary` = VALUES(`is_primary`);

-- Class Schedules
INSERT INTO `class_schedules` (`id`, `schedule_id_code`, `class_id`, `subject_id`, `teacher_id`, `day_of_week`, `start_time`, `end_time`, `room_location`, `academic_session`, `effective_start_date`, `effective_end_date`, `schedule_status`, `notes`) VALUES
(1, 'SCH-2026-0001', 3, 1, 2, 'saturday', '08:00', '08:45', 'Room 301', '2026', '2026-01-01', '2026-12-31', 'active', 'First period Quran recitation & Tajweed.'),
(2, 'SCH-2026-0002', 3, 2, 1, 'saturday', '08:50', '09:35', 'Room 301', '2026', '2026-01-01', '2026-12-31', 'active', 'Second period Hadith Sharif.'),
(3, 'SCH-2026-0003', 3, 4, 4, 'saturday', '09:40', '10:25', 'Room 301', '2026', '2026-01-01', '2026-12-31', 'active', 'Third period General Mathematics.'),
(4, 'SCH-2026-0004', 3, 5, 5, 'sunday', '08:00', '08:45', 'Room 301', '2026', '2026-01-01', '2026-12-31', 'active', 'English grammar & writing composition.'),
(5, 'SCH-2026-0005', 1, 6, 2, 'saturday', '07:30', '10:00', 'Darul Quran Hall 101', '2026', '2026-01-01', '2026-12-31', 'active', 'Morning intensive Sabak & Dhor recitation.')
ON DUPLICATE KEY UPDATE `schedule_id_code` = VALUES(`schedule_id_code`);

-- Users (Default password for all demo accounts is 'admin123' hashed with bcrypt)
-- Hash: $2b$10$s0G6kXhdiH77Je8DjWp9RuRkQl69R4DX.aIX/YP40CLttKJI8bH5S
INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role`, `teacher_id`, `student_id`, `full_name_en`, `full_name_bn`, `phone`, `is_active`) VALUES
(1, 'admin', 'admin@mna-idm.edu.bd', '$2b$10$s0G6kXhdiH77Je8DjWp9RuRkQl69R4DX.aIX/YP40CLttKJI8bH5S', 'super_admin', NULL, NULL, 'System Administrator', 'সিস্টেম অ্যাডমিনিস্ট্রেটর', '01700000000', 1),
(2, 'teacher_halim', 'abdul.halim@mna-idm.edu.bd', '$2b$10$s0G6kXhdiH77Je8DjWp9RuRkQl69R4DX.aIX/YP40CLttKJI8bH5S', 'teacher', 1, NULL, 'Mowlana Abdul Halim', 'মাওলানা আব্দুল হালিম', '01711223344', 1),
(3, 'staff_office', 'office@mna-idm.edu.bd', '$2b$10$s0G6kXhdiH77Je8DjWp9RuRkQl69R4DX.aIX/YP40CLttKJI8bH5S', 'staff', NULL, NULL, 'Madrasha Office Assistant', 'মাদ্রাসা অফিস সহকারী', '01799887766', 1)
ON DUPLICATE KEY UPDATE `username` = VALUES(`username`);

SET FOREIGN_KEY_CHECKS = 1;
