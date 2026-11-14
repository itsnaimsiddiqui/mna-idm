-- MNA-IDM Database Schema (MariaDB 11.4+)
-- Institution: Mowlavi Nazir Ahmed Ideal Dakhil Madrasha (মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা)
-- Phase 1: Student, Teacher, Academic Management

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

-- 2. Families (for linking multiple siblings/students)
CREATE TABLE IF NOT EXISTS `families` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `family_code` VARCHAR(50) NOT NULL UNIQUE,
  `family_name` VARCHAR(150) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Academic Levels (e.g. Ebtedayee, Dakhil, Hifz, Nazera)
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

-- 8. Student-Guardian Junction (Supports multi-parent linking per student)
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

-- 10. Class Schedule / Routines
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

-- 11. Student Performance (Quiz & Exam Scores)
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

-- 12. Student Certificates & Attachments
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

-- 14. Teacher Certificates & Attachments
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

-- 16. Users & Authentication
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

-- 17. Audit Logs (Security & Compliance)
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

SET FOREIGN_KEY_CHECKS = 1;
