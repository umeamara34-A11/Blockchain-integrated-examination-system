-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: blockchain_exam_system
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `attendance_records`
--

DROP TABLE IF EXISTS `attendance_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `attendance_records` (
  `attendance_id` int NOT NULL AUTO_INCREMENT,
  `registration_id` int NOT NULL,
  `schedule_id` int NOT NULL,
  `invigilator_id` int NOT NULL,
  `status` enum('Present','Absent') NOT NULL DEFAULT 'Present',
  `marked_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `attendance_hash` char(64) DEFAULT NULL,
  `blockchain_tx_id` int DEFAULT NULL,
  PRIMARY KEY (`attendance_id`),
  UNIQUE KEY `unique_attendance` (`registration_id`),
  KEY `fk_att_schedule` (`schedule_id`),
  KEY `fk_att_invigilator` (`invigilator_id`),
  KEY `fk_att_blockchain` (`blockchain_tx_id`),
  CONSTRAINT `fk_att_blockchain` FOREIGN KEY (`blockchain_tx_id`) REFERENCES `blockchain_transactions` (`tx_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_att_invigilator` FOREIGN KEY (`invigilator_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_registration` FOREIGN KEY (`registration_id`) REFERENCES `exam_registrations` (`registration_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_att_schedule` FOREIGN KEY (`schedule_id`) REFERENCES `exam_schedules` (`schedule_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance_records`
--

LOCK TABLES `attendance_records` WRITE;
/*!40000 ALTER TABLE `attendance_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `attendance_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT NULL,
  `user_email` varchar(100) DEFAULT NULL,
  `action` varchar(50) NOT NULL,
  `entity_type` varchar(50) DEFAULT NULL,
  `entity_id` int DEFAULT NULL,
  `details` text,
  `ip_address` varchar(45) DEFAULT NULL,
  `previous_log_hash` char(64) DEFAULT NULL,
  `log_hash` char(64) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `idx_audit_user` (`user_id`),
  KEY `idx_audit_entity` (`entity_type`,`entity_id`),
  KEY `idx_audit_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_audit_logs_no_update` BEFORE UPDATE ON `audit_logs` FOR EACH ROW BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is immutable: updates are not allowed';
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_audit_logs_no_delete` BEFORE DELETE ON `audit_logs` FOR EACH ROW BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is immutable: deletes are not allowed';
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `blockchain_transactions`
--

DROP TABLE IF EXISTS `blockchain_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `blockchain_transactions` (
  `tx_id` int NOT NULL AUTO_INCREMENT,
  `tx_hash` varchar(100) DEFAULT NULL,
  `document_type` enum('Paper','Attendance','Result','Marksheet','Certificate') NOT NULL,
  `reference_id` int DEFAULT NULL,
  `document_hash` char(64) NOT NULL,
  `block_number` bigint DEFAULT NULL,
  `network` varchar(50) DEFAULT NULL,
  `contract_address` varchar(100) DEFAULT NULL,
  `status` enum('Pending','Confirmed','Failed') NOT NULL DEFAULT 'Pending',
  `submitted_by` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `confirmed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`tx_id`),
  UNIQUE KEY `tx_hash` (`tx_hash`),
  KEY `idx_bc_hash` (`document_hash`),
  KEY `idx_bc_ref` (`document_type`,`reference_id`),
  KEY `fk_bc_user` (`submitted_by`),
  CONSTRAINT `fk_bc_user` FOREIGN KEY (`submitted_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `blockchain_transactions`
--

LOCK TABLES `blockchain_transactions` WRITE;
/*!40000 ALTER TABLE `blockchain_transactions` DISABLE KEYS */;
/*!40000 ALTER TABLE `blockchain_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `certificates`
--

DROP TABLE IF EXISTS `certificates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `certificates` (
  `certificate_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `program_id` int NOT NULL,
  `certificate_no` varchar(50) NOT NULL,
  `verification_code` varchar(64) NOT NULL,
  `file_path` varchar(255) DEFAULT NULL,
  `document_hash` char(64) DEFAULT NULL,
  `blockchain_tx_id` int DEFAULT NULL,
  `status` enum('Valid','Revoked') DEFAULT 'Valid',
  `issue_date` date NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`certificate_id`),
  UNIQUE KEY `certificate_no` (`certificate_no`),
  UNIQUE KEY `verification_code` (`verification_code`),
  KEY `fk_cert_student` (`student_id`),
  KEY `fk_cert_program` (`program_id`),
  KEY `fk_cert_blockchain` (`blockchain_tx_id`),
  CONSTRAINT `fk_cert_blockchain` FOREIGN KEY (`blockchain_tx_id`) REFERENCES `blockchain_transactions` (`tx_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_cert_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cert_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `certificates`
--

LOCK TABLES `certificates` WRITE;
/*!40000 ALTER TABLE `certificates` DISABLE KEYS */;
/*!40000 ALTER TABLE `certificates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clo_plo_mapping`
--

DROP TABLE IF EXISTS `clo_plo_mapping`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clo_plo_mapping` (
  `mapping_id` int NOT NULL AUTO_INCREMENT,
  `clo_id` int NOT NULL,
  `plo_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`mapping_id`),
  UNIQUE KEY `unique_clo_plo` (`clo_id`,`plo_id`),
  KEY `fk_mapping_plo` (`plo_id`),
  CONSTRAINT `fk_mapping_clo` FOREIGN KEY (`clo_id`) REFERENCES `clos` (`clo_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mapping_plo` FOREIGN KEY (`plo_id`) REFERENCES `plos` (`plo_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clo_plo_mapping`
--

LOCK TABLES `clo_plo_mapping` WRITE;
/*!40000 ALTER TABLE `clo_plo_mapping` DISABLE KEYS */;
INSERT INTO `clo_plo_mapping` VALUES (1,1,1,'2026-11-05 17:42:31'),(2,2,2,'2026-11-05 17:42:31'),(3,3,3,'2026-11-05 17:42:31');
/*!40000 ALTER TABLE `clo_plo_mapping` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clos`
--

DROP TABLE IF EXISTS `clos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clos` (
  `clo_id` int NOT NULL AUTO_INCREMENT,
  `course_id` int NOT NULL,
  `clo_code` varchar(20) NOT NULL,
  `clo_description` varchar(500) NOT NULL,
  `taxonomy_level` varchar(20) DEFAULT NULL,
  `taxonomy_keywords` varchar(500) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`clo_id`),
  UNIQUE KEY `unique_course_clo` (`course_id`,`clo_code`),
  CONSTRAINT `fk_clo_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clos`
--

LOCK TABLES `clos` WRITE;
/*!40000 ALTER TABLE `clos` DISABLE KEYS */;
INSERT INTO `clos` VALUES (1,3,'CLO1','Explain fundamental concepts and technologies used in web engineering',NULL,NULL,'2026-11-05 17:42:31'),(2,3,'CLO2','Design and develop functional web applications using appropriate technologies',NULL,NULL,'2026-11-05 17:42:31'),(3,3,'CLO3','Apply web engineering techniques to develop and evaluate web-based solutions',NULL,NULL,'2026-11-05 17:42:31');
/*!40000 ALTER TABLE `clos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `course_assignments`
--

DROP TABLE IF EXISTS `course_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `course_assignments` (
  `assignment_id` int NOT NULL AUTO_INCREMENT,
  `course_id` int NOT NULL,
  `faculty_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`assignment_id`),
  UNIQUE KEY `unique_course_faculty_semester` (`course_id`,`faculty_id`,`semester_id`),
  KEY `fk_ca_faculty` (`faculty_id`),
  KEY `fk_ca_semester` (`semester_id`),
  CONSTRAINT `fk_ca_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ca_faculty` FOREIGN KEY (`faculty_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ca_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `course_assignments`
--

LOCK TABLES `course_assignments` WRITE;
/*!40000 ALTER TABLE `course_assignments` DISABLE KEYS */;
/*!40000 ALTER TABLE `course_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `courses`
--

DROP TABLE IF EXISTS `courses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `courses` (
  `course_id` int NOT NULL AUTO_INCREMENT,
  `program_id` int NOT NULL,
  `course_code` varchar(20) NOT NULL,
  `course_name` varchar(150) NOT NULL,
  `credit_hours` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`course_id`),
  UNIQUE KEY `course_code` (`course_code`),
  KEY `fk_course_program` (`program_id`),
  CONSTRAINT `fk_course_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `courses`
--

LOCK TABLES `courses` WRITE;
/*!40000 ALTER TABLE `courses` DISABLE KEYS */;
INSERT INTO `courses` VALUES (1,1,'ITC101','Introduction to Information Technology',3,'2026-11-05 17:42:31'),(2,1,'ITC201','Database Systems',3,'2026-11-05 17:42:31'),(3,1,'ITC301','Web Engineering',3,'2026-11-05 17:42:31'),(4,1,'ITC401','Information Security',3,'2026-11-05 17:42:31'),(5,1,'ITC499','Final Year Project',3,'2026-11-05 17:42:31');
/*!40000 ALTER TABLE `courses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `department_id` int NOT NULL AUTO_INCREMENT,
  `department_name` varchar(100) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`department_id`),
  UNIQUE KEY `department_name` (`department_name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` VALUES (1,'Information Technology','2026-11-05 17:42:31'),(2,'Computer Science','2026-11-05 17:42:31'),(3,'Software Engineering','2026-11-05 17:42:31');
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enrollments`
--

DROP TABLE IF EXISTS `enrollments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enrollments` (
  `enrollment_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `course_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `status` enum('Enrolled','Dropped','Completed') DEFAULT 'Enrolled',
  `enrolled_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`enrollment_id`),
  UNIQUE KEY `unique_enrollment` (`student_id`,`course_id`,`semester_id`),
  KEY `fk_enr_course` (`course_id`),
  KEY `fk_enr_semester` (`semester_id`),
  CONSTRAINT `fk_enr_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enr_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enr_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enrollments`
--

LOCK TABLES `enrollments` WRITE;
/*!40000 ALTER TABLE `enrollments` DISABLE KEYS */;
/*!40000 ALTER TABLE `enrollments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `exam_registrations`
--

DROP TABLE IF EXISTS `exam_registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exam_registrations` (
  `registration_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `schedule_id` int NOT NULL,
  `roll_number` varchar(30) NOT NULL,
  `qr_token` varchar(255) NOT NULL,
  `slip_path` varchar(255) DEFAULT NULL,
  `status` enum('Registered','Cancelled') DEFAULT 'Registered',
  `registered_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`registration_id`),
  UNIQUE KEY `roll_number` (`roll_number`),
  UNIQUE KEY `qr_token` (`qr_token`),
  UNIQUE KEY `unique_student_schedule` (`student_id`,`schedule_id`),
  KEY `fk_reg_schedule` (`schedule_id`),
  CONSTRAINT `fk_reg_schedule` FOREIGN KEY (`schedule_id`) REFERENCES `exam_schedules` (`schedule_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reg_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exam_registrations`
--

LOCK TABLES `exam_registrations` WRITE;
/*!40000 ALTER TABLE `exam_registrations` DISABLE KEYS */;
/*!40000 ALTER TABLE `exam_registrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `exam_schedules`
--

DROP TABLE IF EXISTS `exam_schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `exam_schedules` (
  `schedule_id` int NOT NULL AUTO_INCREMENT,
  `paper_id` int NOT NULL,
  `exam_date` date NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `room` varchar(100) NOT NULL,
  `room_id` int DEFAULT NULL,
  `created_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`schedule_id`),
  KEY `fk_schedule_paper` (`paper_id`),
  KEY `fk_schedule_user` (`created_by`),
  KEY `fk_schedule_room` (`room_id`),
  CONSTRAINT `fk_schedule_paper` FOREIGN KEY (`paper_id`) REFERENCES `faculty_exam_papers` (`paper_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_schedule_room` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`room_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_schedule_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exam_schedules`
--

LOCK TABLES `exam_schedules` WRITE;
/*!40000 ALTER TABLE `exam_schedules` DISABLE KEYS */;
/*!40000 ALTER TABLE `exam_schedules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `faculty_exam_papers`
--

DROP TABLE IF EXISTS `faculty_exam_papers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `faculty_exam_papers` (
  `paper_id` int NOT NULL AUTO_INCREMENT,
  `faculty_id` int NOT NULL,
  `course_id` int DEFAULT NULL,
  `semester_id` int DEFAULT NULL,
  `course_code` varchar(20) NOT NULL,
  `course_name` varchar(150) NOT NULL,
  `exam_type` varchar(50) NOT NULL,
  `total_marks` int NOT NULL,
  `file_path` varchar(255) DEFAULT NULL,
  `mongo_doc_id` varchar(50) DEFAULT NULL,
  `paper_hash` char(64) DEFAULT NULL,
  `faculty_signature` text,
  `hod_signature` text,
  `hod_id` int DEFAULT NULL,
  `encryption_iv` varchar(64) DEFAULT NULL,
  `blockchain_tx_id` int DEFAULT NULL,
  `status` enum('Draft','Pending','Approved','Rejected','Scheduled','Conducted','Published') DEFAULT 'Pending',
  `submitted_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `approved_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`paper_id`),
  KEY `fk_faculty_exam_paper` (`faculty_id`),
  KEY `fk_paper_course` (`course_id`),
  KEY `fk_paper_semester` (`semester_id`),
  KEY `fk_paper_hod` (`hod_id`),
  KEY `fk_paper_blockchain` (`blockchain_tx_id`),
  KEY `idx_paper_status` (`status`),
  CONSTRAINT `fk_faculty_exam_paper` FOREIGN KEY (`faculty_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_paper_blockchain` FOREIGN KEY (`blockchain_tx_id`) REFERENCES `blockchain_transactions` (`tx_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_paper_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`),
  CONSTRAINT `fk_paper_hod` FOREIGN KEY (`hod_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_paper_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faculty_exam_papers`
--

LOCK TABLES `faculty_exam_papers` WRITE;
/*!40000 ALTER TABLE `faculty_exam_papers` DISABLE KEYS */;
/*!40000 ALTER TABLE `faculty_exam_papers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `grading_scheme`
--

DROP TABLE IF EXISTS `grading_scheme`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `grading_scheme` (
  `grade_id` int NOT NULL AUTO_INCREMENT,
  `grade_letter` varchar(3) NOT NULL,
  `min_percentage` decimal(5,2) NOT NULL,
  `max_percentage` decimal(5,2) NOT NULL,
  `grade_points` decimal(3,2) NOT NULL,
  PRIMARY KEY (`grade_id`),
  UNIQUE KEY `grade_letter` (`grade_letter`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `grading_scheme`
--

LOCK TABLES `grading_scheme` WRITE;
/*!40000 ALTER TABLE `grading_scheme` DISABLE KEYS */;
INSERT INTO `grading_scheme` VALUES (1,'A+',90.00,100.00,4.00),(2,'A',85.00,89.99,4.00),(3,'A-',80.00,84.99,3.67),(4,'B+',75.00,79.99,3.33),(5,'B',70.00,74.99,3.00),(6,'B-',65.00,69.99,2.67),(7,'C+',60.00,64.99,2.33),(8,'C',55.00,59.99,2.00),(9,'D',50.00,54.99,1.00),(10,'F',0.00,49.99,0.00);
/*!40000 ALTER TABLE `grading_scheme` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `invigilator_assignments`
--

DROP TABLE IF EXISTS `invigilator_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `invigilator_assignments` (
  `assignment_id` int NOT NULL AUTO_INCREMENT,
  `schedule_id` int NOT NULL,
  `invigilator_id` int NOT NULL,
  `assigned_by` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`assignment_id`),
  UNIQUE KEY `unique_schedule_invigilator` (`schedule_id`,`invigilator_id`),
  KEY `fk_ia_invigilator` (`invigilator_id`),
  KEY `fk_ia_assigned_by` (`assigned_by`),
  CONSTRAINT `fk_ia_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ia_invigilator` FOREIGN KEY (`invigilator_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ia_schedule` FOREIGN KEY (`schedule_id`) REFERENCES `exam_schedules` (`schedule_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invigilator_assignments`
--

LOCK TABLES `invigilator_assignments` WRITE;
/*!40000 ALTER TABLE `invigilator_assignments` DISABLE KEYS */;
/*!40000 ALTER TABLE `invigilator_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `marksheets`
--

DROP TABLE IF EXISTS `marksheets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `marksheets` (
  `marksheet_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `verification_code` varchar(64) NOT NULL,
  `file_path` varchar(255) DEFAULT NULL,
  `document_hash` char(64) DEFAULT NULL,
  `blockchain_tx_id` int DEFAULT NULL,
  `issued_by` int DEFAULT NULL,
  `issued_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`marksheet_id`),
  UNIQUE KEY `verification_code` (`verification_code`),
  UNIQUE KEY `unique_student_semester_marksheet` (`student_id`,`semester_id`),
  KEY `fk_ms_semester` (`semester_id`),
  KEY `fk_ms_blockchain` (`blockchain_tx_id`),
  KEY `fk_ms_issuer` (`issued_by`),
  CONSTRAINT `fk_ms_blockchain` FOREIGN KEY (`blockchain_tx_id`) REFERENCES `blockchain_transactions` (`tx_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ms_issuer` FOREIGN KEY (`issued_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ms_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ms_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `marksheets`
--

LOCK TABLES `marksheets` WRITE;
/*!40000 ALTER TABLE `marksheets` DISABLE KEYS */;
/*!40000 ALTER TABLE `marksheets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `title` varchar(150) NOT NULL,
  `message` text NOT NULL,
  `channel` enum('InApp','Email','SMS') NOT NULL DEFAULT 'InApp',
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notif_user` (`user_id`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paper_question_clos`
--

DROP TABLE IF EXISTS `paper_question_clos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paper_question_clos` (
  `question_clo_id` int NOT NULL AUTO_INCREMENT,
  `question_id` int NOT NULL,
  `clo_id` int NOT NULL,
  PRIMARY KEY (`question_clo_id`),
  UNIQUE KEY `unique_question_clo` (`question_id`,`clo_id`),
  KEY `fk_pqc_clo` (`clo_id`),
  CONSTRAINT `fk_pqc_clo` FOREIGN KEY (`clo_id`) REFERENCES `clos` (`clo_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pqc_question` FOREIGN KEY (`question_id`) REFERENCES `paper_questions` (`question_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paper_question_clos`
--

LOCK TABLES `paper_question_clos` WRITE;
/*!40000 ALTER TABLE `paper_question_clos` DISABLE KEYS */;
/*!40000 ALTER TABLE `paper_question_clos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paper_questions`
--

DROP TABLE IF EXISTS `paper_questions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paper_questions` (
  `question_id` int NOT NULL AUTO_INCREMENT,
  `paper_id` int NOT NULL,
  `question_no` int NOT NULL,
  `question_text` text NOT NULL,
  `marks` int NOT NULL,
  `taxonomy_level` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`question_id`),
  UNIQUE KEY `unique_paper_question` (`paper_id`,`question_no`),
  CONSTRAINT `fk_pq_paper` FOREIGN KEY (`paper_id`) REFERENCES `faculty_exam_papers` (`paper_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paper_questions`
--

LOCK TABLES `paper_questions` WRITE;
/*!40000 ALTER TABLE `paper_questions` DISABLE KEYS */;
/*!40000 ALTER TABLE `paper_questions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paper_review_history`
--

DROP TABLE IF EXISTS `paper_review_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paper_review_history` (
  `review_id` int NOT NULL AUTO_INCREMENT,
  `paper_id` int NOT NULL,
  `reviewer_id` int NOT NULL,
  `decision` enum('Approved','Rejected') NOT NULL,
  `review_comment` text,
  `signature` text,
  `reviewed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`review_id`),
  KEY `fk_review_paper` (`paper_id`),
  KEY `fk_review_user` (`reviewer_id`),
  CONSTRAINT `fk_review_paper` FOREIGN KEY (`paper_id`) REFERENCES `faculty_exam_papers` (`paper_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_review_user` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paper_review_history`
--

LOCK TABLES `paper_review_history` WRITE;
/*!40000 ALTER TABLE `paper_review_history` DISABLE KEYS */;
/*!40000 ALTER TABLE `paper_review_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `plos`
--

DROP TABLE IF EXISTS `plos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `plos` (
  `plo_id` int NOT NULL AUTO_INCREMENT,
  `program_id` int NOT NULL,
  `plo_code` varchar(20) NOT NULL,
  `plo_description` varchar(500) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`plo_id`),
  UNIQUE KEY `unique_program_plo` (`program_id`,`plo_code`),
  CONSTRAINT `fk_plo_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `plos`
--

LOCK TABLES `plos` WRITE;
/*!40000 ALTER TABLE `plos` DISABLE KEYS */;
INSERT INTO `plos` VALUES (1,1,'PLO1','Apply knowledge of computing and information technology to solve technical problems','2026-11-05 17:42:31'),(2,1,'PLO2','Analyze and design solutions to information technology problems','2026-11-05 17:42:31'),(3,1,'PLO3','Communicate technical solutions effectively using appropriate tools','2026-11-05 17:42:31');
/*!40000 ALTER TABLE `plos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `programs`
--

DROP TABLE IF EXISTS `programs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `programs` (
  `program_id` int NOT NULL AUTO_INCREMENT,
  `department_id` int NOT NULL,
  `program_name` varchar(150) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`program_id`),
  UNIQUE KEY `unique_department_program` (`department_id`,`program_name`),
  CONSTRAINT `fk_program_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `programs`
--

LOCK TABLES `programs` WRITE;
/*!40000 ALTER TABLE `programs` DISABLE KEYS */;
INSERT INTO `programs` VALUES (1,1,'Bachelor of Information Technology','2026-11-05 17:42:31'),(2,2,'Bachelor of Computer Science','2026-11-05 17:42:31'),(3,3,'Bachelor of Software Engineering','2026-11-05 17:42:31');
/*!40000 ALTER TABLE `programs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` int NOT NULL AUTO_INCREMENT,
  `role_name` varchar(50) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `role_name` (`role_name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'Admin','Manages users and system settings'),(2,'Faculty','Creates and submits examination papers'),(3,'HOD','Reviews and approves examination papers'),(4,'Exam Cell','Manages exam schedules and arrangements'),(5,'Student','Views examination schedules and results'),(6,'Invigilator','Marks exam attendance using QR codes');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rooms`
--

DROP TABLE IF EXISTS `rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rooms` (
  `room_id` int NOT NULL AUTO_INCREMENT,
  `room_name` varchar(100) NOT NULL,
  `building` varchar(100) DEFAULT NULL,
  `capacity` int NOT NULL,
  `status` enum('Available','Unavailable') DEFAULT 'Available',
  PRIMARY KEY (`room_id`),
  UNIQUE KEY `room_name` (`room_name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rooms`
--

LOCK TABLES `rooms` WRITE;
/*!40000 ALTER TABLE `rooms` DISABLE KEYS */;
INSERT INTO `rooms` VALUES (1,'Room 101','Main Block',60,'Available'),(2,'Room 102','Main Block',60,'Available'),(3,'Lab 1','IT Block',40,'Available');
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `semesters`
--

DROP TABLE IF EXISTS `semesters`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `semesters` (
  `semester_id` int NOT NULL AUTO_INCREMENT,
  `semester_name` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `status` enum('Upcoming','Active','Completed') DEFAULT 'Upcoming',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`semester_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `semesters`
--

LOCK TABLES `semesters` WRITE;
/*!40000 ALTER TABLE `semesters` DISABLE KEYS */;
INSERT INTO `semesters` VALUES (1,'Spring 2026','2026-02-01','2026-06-30','Completed','2026-11-05 17:42:31'),(2,'Fall 2026','2026-09-01','2027-01-31','Active','2026-11-05 17:42:31');
/*!40000 ALTER TABLE `semesters` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_fee_status`
--

DROP TABLE IF EXISTS `student_fee_status`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_fee_status` (
  `fee_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `status` enum('Paid','Unpaid','Waived') NOT NULL DEFAULT 'Unpaid',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`fee_id`),
  UNIQUE KEY `unique_student_semester_fee` (`student_id`,`semester_id`),
  KEY `fk_fee_semester` (`semester_id`),
  CONSTRAINT `fk_fee_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fee_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_fee_status`
--

LOCK TABLES `student_fee_status` WRITE;
/*!40000 ALTER TABLE `student_fee_status` DISABLE KEYS */;
/*!40000 ALTER TABLE `student_fee_status` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_gpa`
--

DROP TABLE IF EXISTS `student_gpa`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_gpa` (
  `gpa_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `semester_credit_hours` int NOT NULL DEFAULT '0',
  `gpa` decimal(4,2) NOT NULL,
  `cgpa` decimal(4,2) NOT NULL,
  `calculated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`gpa_id`),
  UNIQUE KEY `unique_student_semester_gpa` (`student_id`,`semester_id`),
  KEY `fk_gpa_semester` (`semester_id`),
  CONSTRAINT `fk_gpa_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_gpa_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_gpa`
--

LOCK TABLES `student_gpa` WRITE;
/*!40000 ALTER TABLE `student_gpa` DISABLE KEYS */;
/*!40000 ALTER TABLE `student_gpa` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `student_results`
--

DROP TABLE IF EXISTS `student_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_results` (
  `result_id` int NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `course_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `marks_obtained` decimal(6,2) NOT NULL,
  `total_marks` decimal(6,2) NOT NULL,
  `grade` varchar(3) DEFAULT NULL,
  `grade_points` decimal(3,2) DEFAULT NULL,
  `status` enum('Draft','Submitted','Approved','Published') NOT NULL DEFAULT 'Draft',
  `entered_by` int DEFAULT NULL,
  `approved_by` int DEFAULT NULL,
  `approval_signature` text,
  `result_hash` char(64) DEFAULT NULL,
  `blockchain_tx_id` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`result_id`),
  UNIQUE KEY `unique_student_course_semester` (`student_id`,`course_id`,`semester_id`),
  KEY `fk_res_course` (`course_id`),
  KEY `fk_res_semester` (`semester_id`),
  KEY `fk_res_entered` (`entered_by`),
  KEY `fk_res_approved` (`approved_by`),
  KEY `fk_res_blockchain` (`blockchain_tx_id`),
  CONSTRAINT `fk_res_approved` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_res_blockchain` FOREIGN KEY (`blockchain_tx_id`) REFERENCES `blockchain_transactions` (`tx_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_res_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_entered` FOREIGN KEY (`entered_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_res_semester` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`semester_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_student` FOREIGN KEY (`student_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_results`
--

LOCK TABLES `student_results` WRITE;
/*!40000 ALTER TABLE `student_results` DISABLE KEYS */;
/*!40000 ALTER TABLE `student_results` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_keys`
--

DROP TABLE IF EXISTS `user_keys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_keys` (
  `key_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `public_key` text NOT NULL,
  `private_key_encrypted` text,
  `key_fingerprint` char(64) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `revoked_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`key_id`),
  KEY `fk_key_user` (`user_id`),
  CONSTRAINT `fk_key_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_keys`
--

LOCK TABLES `user_keys` WRITE;
/*!40000 ALTER TABLE `user_keys` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_keys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `role_id` int NOT NULL,
  `department_id` int DEFAULT NULL,
  `program_id` int DEFAULT NULL,
  `registration_no` varchar(30) DEFAULT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `two_fa_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `two_fa_secret` varchar(255) DEFAULT NULL,
  `status` enum('Active','Inactive') DEFAULT 'Active',
  `last_login` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `registration_no` (`registration_no`),
  KEY `fk_users_role` (`role_id`),
  KEY `fk_users_department` (`department_id`),
  KEY `fk_users_program` (`program_id`),
  CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,1,NULL,NULL,NULL,'System Administrator','admin@test.com','$2b$10$gghhVVbwd.uozh3KI33o5us/TLMiX5sfkg5sBNjNTv33wvKfj9Or6',NULL,0,NULL,'Active',NULL,'2026-11-05 17:47:47'),(2,2,1,1,NULL,'Faculty Member','faculty@test.com','$2b$10$JpvJ3nFfpdp.11gNz0O.GOiNjfdP7hP0HASradJYScSZkCWE.Hd06',NULL,0,NULL,'Active',NULL,'2026-11-05 17:47:48'),(3,3,1,1,NULL,'Head of Department','hod@test.com','$2b$10$ij4QIS0Viz3ws5yvpnQUXuEp/pkDMbUZgFXRLv558ipE9Plt6keHy',NULL,0,NULL,'Active',NULL,'2026-11-05 17:47:48'),(4,4,NULL,NULL,NULL,'Exam Cell Officer','examcell@test.com','$2b$10$7PXdaoVi6XnHfTmDqdEvkeOKOGIKraSCJ1JcCkzWMeotNClA9Ivpi',NULL,0,NULL,'Active',NULL,'2026-11-05 17:47:48'),(5,5,1,1,NULL,'Student User','student@test.com','$2b$10$7gLnDNzJrbu/TgIVGe9yhOZgNYApjVyYeQUwa/Yp07DygfgfQZA5C',NULL,0,NULL,'Active',NULL,'2026-11-05 17:47:48');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary view structure for view `v_paper_clo_plo_alignment`
--

DROP TABLE IF EXISTS `v_paper_clo_plo_alignment`;
/*!50001 DROP VIEW IF EXISTS `v_paper_clo_plo_alignment`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_paper_clo_plo_alignment` AS SELECT 
 1 AS `paper_id`,
 1 AS `course_code`,
 1 AS `question_no`,
 1 AS `marks`,
 1 AS `clo_code`,
 1 AS `plo_code`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_questions_without_clo`
--

DROP TABLE IF EXISTS `v_questions_without_clo`;
/*!50001 DROP VIEW IF EXISTS `v_questions_without_clo`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_questions_without_clo` AS SELECT 
 1 AS `paper_id`,
 1 AS `question_id`,
 1 AS `question_no`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_student_transcript`
--

DROP TABLE IF EXISTS `v_student_transcript`;
/*!50001 DROP VIEW IF EXISTS `v_student_transcript`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_student_transcript` AS SELECT 
 1 AS `student_id`,
 1 AS `full_name`,
 1 AS `semester_name`,
 1 AS `course_code`,
 1 AS `course_name`,
 1 AS `credit_hours`,
 1 AS `marks_obtained`,
 1 AS `total_marks`,
 1 AS `grade`,
 1 AS `grade_points`*/;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `verification_logs`
--

DROP TABLE IF EXISTS `verification_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `verification_logs` (
  `verification_id` int NOT NULL AUTO_INCREMENT,
  `document_type` enum('Paper','Marksheet','Certificate','Unknown') NOT NULL DEFAULT 'Unknown',
  `reference_code` varchar(64) DEFAULT NULL,
  `uploaded_document_hash` char(64) DEFAULT NULL,
  `result` enum('Authentic','Tampered','Not Found') NOT NULL,
  `requester_ip` varchar(45) DEFAULT NULL,
  `verified_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`verification_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `verification_logs`
--

LOCK TABLES `verification_logs` WRITE;
/*!40000 ALTER TABLE `verification_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `verification_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Final view structure for view `v_paper_clo_plo_alignment`
--

/*!50001 DROP VIEW IF EXISTS `v_paper_clo_plo_alignment`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_paper_clo_plo_alignment` AS select `p`.`paper_id` AS `paper_id`,`p`.`course_code` AS `course_code`,`q`.`question_no` AS `question_no`,`q`.`marks` AS `marks`,`c`.`clo_code` AS `clo_code`,`pl`.`plo_code` AS `plo_code` from (((((`faculty_exam_papers` `p` join `paper_questions` `q` on((`q`.`paper_id` = `p`.`paper_id`))) left join `paper_question_clos` `qc` on((`qc`.`question_id` = `q`.`question_id`))) left join `clos` `c` on((`c`.`clo_id` = `qc`.`clo_id`))) left join `clo_plo_mapping` `m` on((`m`.`clo_id` = `c`.`clo_id`))) left join `plos` `pl` on((`pl`.`plo_id` = `m`.`plo_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_questions_without_clo`
--

/*!50001 DROP VIEW IF EXISTS `v_questions_without_clo`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_questions_without_clo` AS select `q`.`paper_id` AS `paper_id`,`q`.`question_id` AS `question_id`,`q`.`question_no` AS `question_no` from (`paper_questions` `q` left join `paper_question_clos` `qc` on((`qc`.`question_id` = `q`.`question_id`))) where (`qc`.`question_id` is null) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_student_transcript`
--

/*!50001 DROP VIEW IF EXISTS `v_student_transcript`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_student_transcript` AS select `r`.`student_id` AS `student_id`,`u`.`full_name` AS `full_name`,`s`.`semester_name` AS `semester_name`,`c`.`course_code` AS `course_code`,`c`.`course_name` AS `course_name`,`c`.`credit_hours` AS `credit_hours`,`r`.`marks_obtained` AS `marks_obtained`,`r`.`total_marks` AS `total_marks`,`r`.`grade` AS `grade`,`r`.`grade_points` AS `grade_points` from (((`student_results` `r` join `users` `u` on((`u`.`user_id` = `r`.`student_id`))) join `courses` `c` on((`c`.`course_id` = `r`.`course_id`))) join `semesters` `s` on((`s`.`semester_id` = `r`.`semester_id`))) where (`r`.`status` = 'Published') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-06 11:03:57
