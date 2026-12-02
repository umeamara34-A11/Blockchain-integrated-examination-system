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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `attendance_records`
--

LOCK TABLES `attendance_records` WRITE;
/*!40000 ALTER TABLE `attendance_records` DISABLE KEYS */;
INSERT INTO `attendance_records` VALUES (1,2,2,7,'Present','2026-11-11 05:10:01','0359d7c02f8727422fbe75e5fb84b72b87db29d3d6482db7544d59bd0634f770',3);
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
) ENGINE=InnoDB AUTO_INCREMENT=129 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','0000000000000000000000000000000000000000000000000000000000000000','2d58bfffbd6388986c22fb67a5637672b0f4ccfc13e1860097b51c107fe3c9b2','2026-11-08 07:15:47'),(2,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','2d58bfffbd6388986c22fb67a5637672b0f4ccfc13e1860097b51c107fe3c9b2','894bdda3fd7cd6dbac6a687d02656c8df5cb5550665a64b620aa60b11f56c1af','2026-11-08 07:15:47'),(3,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','894bdda3fd7cd6dbac6a687d02656c8df5cb5550665a64b620aa60b11f56c1af','9258b90fec55dfcd9e33e2d083fd830378ff39f007ee4d0770c4383cad18762c','2026-11-08 07:26:58'),(4,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','9258b90fec55dfcd9e33e2d083fd830378ff39f007ee4d0770c4383cad18762c','bba7baa143f2d8678fd52cd1ec959f1e47269f963e11eb16773ea6c6255a2e58','2026-11-08 07:26:58'),(5,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','bba7baa143f2d8678fd52cd1ec959f1e47269f963e11eb16773ea6c6255a2e58','c292570c6582c52e419eeff872036e4467a8fb03bdaae4cc22d5cd769e3a3e3d','2026-11-08 07:30:06'),(6,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','c292570c6582c52e419eeff872036e4467a8fb03bdaae4cc22d5cd769e3a3e3d','edd61d7db330734d1fe0ee31321b2e115a654753f578ea6d0f9f6c46ff01e847','2026-11-08 07:30:06'),(7,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','edd61d7db330734d1fe0ee31321b2e115a654753f578ea6d0f9f6c46ff01e847','dd70e1c1b194d7eddc6b09e6153e8e9109e1212e09a60d3ef3441c22f050aed4','2026-11-11 05:10:02'),(8,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','dd70e1c1b194d7eddc6b09e6153e8e9109e1212e09a60d3ef3441c22f050aed4','2fdd752ce5ea376fb5d966a79a14d219754452561b999e199f7fa12d3e049a25','2026-11-11 05:10:02'),(9,1,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','2fdd752ce5ea376fb5d966a79a14d219754452561b999e199f7fa12d3e049a25','a29ddcd018f0a017dce72bb3bc5877b2a5cc6f9447167d48309dea9253921972','2026-11-14 06:05:22'),(10,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','a29ddcd018f0a017dce72bb3bc5877b2a5cc6f9447167d48309dea9253921972','fff2a130b77ca80421bbf9ee45cd577f83ef56073c7fe94b78c407feac9166e0','2026-11-24 07:46:56'),(11,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','fff2a130b77ca80421bbf9ee45cd577f83ef56073c7fe94b78c407feac9166e0','8eb0da2939a068c47dbf9b56807a6e2f7530b670c1c5fd9cd8a994c3ab1eb552','2026-11-24 07:46:56'),(12,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','8eb0da2939a068c47dbf9b56807a6e2f7530b670c1c5fd9cd8a994c3ab1eb552','c438e933e11e98db8f07ad17c1f982477eaac7d39a6f3825083f2f1db1257921','2026-11-25 04:29:21'),(13,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','c438e933e11e98db8f07ad17c1f982477eaac7d39a6f3825083f2f1db1257921','9a3985a407844434bea757365028311828f7bb4ddead7a95ac4b83967a225d6e','2026-11-25 04:29:22'),(14,2,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','9a3985a407844434bea757365028311828f7bb4ddead7a95ac4b83967a225d6e','2e40dba6ec359041581fc5862516eac327054fad4f20edde91dbd1596ad680bc','2026-11-25 04:32:25'),(15,2,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','2e40dba6ec359041581fc5862516eac327054fad4f20edde91dbd1596ad680bc','c8d857e3e85ab5eef8679e0bf4b526b507cb7ecd72bfb670c39e5a48487bc1f1','2026-11-25 04:34:42'),(16,13,NULL,'USER_REGISTERED','User',13,'Student sign-up','::1','c8d857e3e85ab5eef8679e0bf4b526b507cb7ecd72bfb670c39e5a48487bc1f1','0422f57a3001d6f0d97c88dd25a284e1ce0ede045be6902c99cc279cc4fbdf9c','2026-11-25 04:40:27'),(17,13,NULL,'LOGIN_FAILED','User',13,'Wrong email or password','::1','0422f57a3001d6f0d97c88dd25a284e1ce0ede045be6902c99cc279cc4fbdf9c','a35a3e3edb7e06f8823a12bc980f6ead39db21f2c23d003554ee5a27795edc05','2026-11-25 04:40:27'),(18,NULL,NULL,'LOGIN_FAILED','User',NULL,'Wrong email or password','::1','a35a3e3edb7e06f8823a12bc980f6ead39db21f2c23d003554ee5a27795edc05','90eab386d478a8f532bedd483e024c55e1df661bded6b0a234008472581a2e7d','2026-11-25 04:40:27'),(19,13,NULL,'LOGIN_SUCCESS','User',13,'Logged in','::1','90eab386d478a8f532bedd483e024c55e1df661bded6b0a234008472581a2e7d','a27c0efe810d901bad90d8e073ec7f192bc50ec893d623932c2d9820518b78b9','2026-11-25 04:40:27'),(20,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','a27c0efe810d901bad90d8e073ec7f192bc50ec893d623932c2d9820518b78b9','59fdee0011c9af60aac6c2dc244f031821107c8421afeac2b41af428560e0a40','2026-11-25 04:40:27'),(21,1,NULL,'USER_STATUS_CHANGED','User',13,'now Inactive','::1','59fdee0011c9af60aac6c2dc244f031821107c8421afeac2b41af428560e0a40','cb537e18b3818d4431554d939ec0d80601870f1baedcce126dce16d5396eab75','2026-11-25 04:40:27'),(22,13,NULL,'LOGIN_BLOCKED','User',13,'Inactive account','::1','cb537e18b3818d4431554d939ec0d80601870f1baedcce126dce16d5396eab75','7f7b329b090d56a1f6cbacef821132c008a510388bd39d062f7e152101399612','2026-11-25 04:40:28'),(23,1,NULL,'USER_STATUS_CHANGED','User',13,'now Active','::1','7f7b329b090d56a1f6cbacef821132c008a510388bd39d062f7e152101399612','7614cea2f10a226656301d928dd4b1a379fd4bbad17f8fc92d86b5dbac72a958','2026-11-25 04:40:28'),(24,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','7614cea2f10a226656301d928dd4b1a379fd4bbad17f8fc92d86b5dbac72a958','f153353e0317cf0fd78e2e752104ab20f90d96203be910e0eef2ea3f6144c57f','2026-11-25 04:40:28'),(25,2,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','f153353e0317cf0fd78e2e752104ab20f90d96203be910e0eef2ea3f6144c57f','a34a9b919d0a8a1cc12e5b35a87611e0ad5645b374019e6d30b91494cbbbf84d','2026-11-25 04:40:29'),(26,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','a34a9b919d0a8a1cc12e5b35a87611e0ad5645b374019e6d30b91494cbbbf84d','92a6b548f381b6bbe0228d82052ac7b0927658b0c4a580dff82f7b51ad46d6fd','2026-11-25 04:40:29'),(27,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','92a6b548f381b6bbe0228d82052ac7b0927658b0c4a580dff82f7b51ad46d6fd','d17776b277b0a91941e4b54c62cc53e6563c475997e70e024945222786535dfe','2026-11-25 04:42:57'),(28,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','d17776b277b0a91941e4b54c62cc53e6563c475997e70e024945222786535dfe','8a60e8ba24497ba0242a9a5ac98acf3acb5068789d85856a4b5cf39e57046d2d','2026-11-25 04:42:57'),(29,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','8a60e8ba24497ba0242a9a5ac98acf3acb5068789d85856a4b5cf39e57046d2d','aae56676509509c0fa4cc1efe04846574cb08c6f7cd4590578bf994a2f76a1b6','2026-11-25 04:42:57'),(30,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','aae56676509509c0fa4cc1efe04846574cb08c6f7cd4590578bf994a2f76a1b6','67f4fbb0f10c8c529390d018781175ac445bec29d3f30101950e449c57ce675f','2026-11-25 04:42:57'),(31,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','67f4fbb0f10c8c529390d018781175ac445bec29d3f30101950e449c57ce675f','fbf0744e27a5ec80c9f648b345bc08a96fcd7b8e5cca87b495bdcd740564077b','2026-11-25 04:42:57'),(32,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','fbf0744e27a5ec80c9f648b345bc08a96fcd7b8e5cca87b495bdcd740564077b','6ce9f5c9b9a1d47670a9f9fda003abef0f9d67607ffcac06d8d4c3a43997237d','2026-11-25 04:42:57'),(33,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','6ce9f5c9b9a1d47670a9f9fda003abef0f9d67607ffcac06d8d4c3a43997237d','4209d23f864b7807807b0521398dc1c46b4184ae8599fc6e8f13b88f43c7ca21','2026-11-25 04:42:58'),(34,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','4209d23f864b7807807b0521398dc1c46b4184ae8599fc6e8f13b88f43c7ca21','91124ece1930c06ab7bce68c7b9cfc8223b743e3e49bbac9376093b333e21f31','2026-11-25 04:55:02'),(35,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','91124ece1930c06ab7bce68c7b9cfc8223b743e3e49bbac9376093b333e21f31','be9e90a18ccb27e433cd360d89760a83f93b873afdc2594467b43763ac62639e','2026-11-25 04:55:03'),(36,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','be9e90a18ccb27e433cd360d89760a83f93b873afdc2594467b43763ac62639e','50d60be84ece96d4a376a6f3c7b61f06814508c9fa019ee5e85089041f5fa030','2026-11-25 04:55:03'),(37,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','50d60be84ece96d4a376a6f3c7b61f06814508c9fa019ee5e85089041f5fa030','49b84be08df7cbb2c7f66e3d5cf7f45792244d6dc264453ee669ac85eb095fa7','2026-11-25 04:55:03'),(38,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','49b84be08df7cbb2c7f66e3d5cf7f45792244d6dc264453ee669ac85eb095fa7','1dc72c5d6d191c57b2fd825d630d2fa71e213972e8e5761bfa26337ea5479c33','2026-11-25 05:18:28'),(39,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','1dc72c5d6d191c57b2fd825d630d2fa71e213972e8e5761bfa26337ea5479c33','470b9cf914e2a1f0b9bd33740552da98be604a82d7cb922d18fe17c81030c58b','2026-11-25 05:18:28'),(40,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','470b9cf914e2a1f0b9bd33740552da98be604a82d7cb922d18fe17c81030c58b','ce2a5dafc100137ec3d7e14630a77533c541ddefdc0cc82adf5b2207fcda545c','2026-11-25 05:18:28'),(41,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','ce2a5dafc100137ec3d7e14630a77533c541ddefdc0cc82adf5b2207fcda545c','c6859ed911f7d41ab9f3d4b4d949921a0ba1e3997f02487ce5e2c85db14eb188','2026-11-25 05:18:28'),(42,3,NULL,'COURSE_ASSIGNED','Assignment',4,'course 28, faculty 2, semester 2','::1','c6859ed911f7d41ab9f3d4b4d949921a0ba1e3997f02487ce5e2c85db14eb188','e2c5a4183f5cafe35274307b9acc9a71bebf4ce47f74abeab842dedbc713b204','2026-11-25 05:18:28'),(43,3,NULL,'COURSE_UNASSIGNED','Assignment',4,'Assignment removed','::1','e2c5a4183f5cafe35274307b9acc9a71bebf4ce47f74abeab842dedbc713b204','ba84a816a55fdfc704e9f013e7ff3eff5820e8076ba950468cf157ef6118fa15','2026-11-25 05:18:28'),(44,14,NULL,'USER_REGISTERED','User',14,'Student sign-up','::1','ba84a816a55fdfc704e9f013e7ff3eff5820e8076ba950468cf157ef6118fa15','f3d1c6b52cbdc1fa2df5191738f21b3601e9a64aa9371405744187e5634402f8','2026-11-25 05:18:29'),(45,14,NULL,'LOGIN_FAILED','User',14,'Wrong email or password','::1','f3d1c6b52cbdc1fa2df5191738f21b3601e9a64aa9371405744187e5634402f8','a6724f5934f92902153e88e9ed1e57dc4b947e61dadb799727a88327396120aa','2026-11-25 05:18:29'),(46,NULL,NULL,'LOGIN_FAILED','User',NULL,'Wrong email or password','::1','a6724f5934f92902153e88e9ed1e57dc4b947e61dadb799727a88327396120aa','27e8d3357e300c8121d3de5fe45053d9391348d471ad5f330975764f2fc1783b','2026-11-25 05:18:29'),(47,14,NULL,'LOGIN_SUCCESS','User',14,'Logged in','::1','27e8d3357e300c8121d3de5fe45053d9391348d471ad5f330975764f2fc1783b','ef3f2d6ea887f69a6c794ddd33b1c7afe8d6d099546112f6b0d7ecbba111d958','2026-11-25 05:18:29'),(48,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','ef3f2d6ea887f69a6c794ddd33b1c7afe8d6d099546112f6b0d7ecbba111d958','eb41431c92f1ffc027948ac15c066d169fcd6319f00a77d96e7faf704917a8a8','2026-11-25 05:18:29'),(49,1,NULL,'USER_STATUS_CHANGED','User',14,'now Inactive','::1','eb41431c92f1ffc027948ac15c066d169fcd6319f00a77d96e7faf704917a8a8','f2ac0939fc16e71b5fa8d7633052a1d5c1c47a13118e11f112ecbe1a3323b063','2026-11-25 05:18:29'),(50,14,NULL,'LOGIN_BLOCKED','User',14,'Inactive account','::1','f2ac0939fc16e71b5fa8d7633052a1d5c1c47a13118e11f112ecbe1a3323b063','fee8642892e5f695534b6f49b9c9aeca91382dcbcc245c59abbcee54c59eaa63','2026-11-25 05:18:29'),(51,1,NULL,'USER_STATUS_CHANGED','User',14,'now Active','::1','fee8642892e5f695534b6f49b9c9aeca91382dcbcc245c59abbcee54c59eaa63','f3777114e586b7c4a066a37d069582227c78cde42cc99d79d27683719d2351aa','2026-11-25 05:18:29'),(52,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','f3777114e586b7c4a066a37d069582227c78cde42cc99d79d27683719d2351aa','f24b9f94c230bdb342642e81c79ae21b248be72d5a095b82631203e0a3d6e08c','2026-11-25 05:18:29'),(53,2,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','f24b9f94c230bdb342642e81c79ae21b248be72d5a095b82631203e0a3d6e08c','a22a1d182afe161475becab898c87e475d089f840fcdaf6e6fc24e4fa96ee5d0','2026-11-25 05:18:30'),(54,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','a22a1d182afe161475becab898c87e475d089f840fcdaf6e6fc24e4fa96ee5d0','e86ba75ec819a8173c770a2cb4086222120a6e759c263bbc278143873debda13','2026-11-25 05:18:30'),(55,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','e86ba75ec819a8173c770a2cb4086222120a6e759c263bbc278143873debda13','d6a0518608257129e31324963a59057178e787e4afd9115f9c8ace1d9bf42788','2026-11-25 05:18:31'),(56,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','d6a0518608257129e31324963a59057178e787e4afd9115f9c8ace1d9bf42788','ca34b4ca95addfa76c443ea15eb6d6094dd1787651aeded93d899eb35e7884d3','2026-11-25 05:18:31'),(57,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','ca34b4ca95addfa76c443ea15eb6d6094dd1787651aeded93d899eb35e7884d3','3fffc922d3f821a52ac8660b33696fdf3ccae7ba9e48004b5bcdbf31141cd8f8','2026-11-25 05:18:31'),(58,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','3fffc922d3f821a52ac8660b33696fdf3ccae7ba9e48004b5bcdbf31141cd8f8','6de5daf7bf592db0c1126ba1a312a6bdea5c62542e2e81ca0640cc31823ff6bf','2026-11-25 05:18:31'),(59,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','6de5daf7bf592db0c1126ba1a312a6bdea5c62542e2e81ca0640cc31823ff6bf','690b14e4c43fe080a7bc7a39f94d5b9a32679b6e86ca76bb92d3438dc05b4ac8','2026-11-25 05:18:31'),(60,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','690b14e4c43fe080a7bc7a39f94d5b9a32679b6e86ca76bb92d3438dc05b4ac8','752c93d472347c49cf15912ad9b165aff1cc8488c19a4c0b56d1a4b002abcb85','2026-11-25 05:18:31'),(61,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','752c93d472347c49cf15912ad9b165aff1cc8488c19a4c0b56d1a4b002abcb85','82c268b749bd6b808d775c66dbba2ed0ade30345d3d96dc75ee4fc3c68cf0e40','2026-11-25 05:18:31'),(62,15,NULL,'USER_REGISTERED','User',15,'Student sign-up','::1','82c268b749bd6b808d775c66dbba2ed0ade30345d3d96dc75ee4fc3c68cf0e40','8442f48bf9010892055a6372a557dde6a65b86927133e57344b93b9f4314720d','2026-11-28 14:23:05'),(63,15,NULL,'LOGIN_FAILED','User',15,'Wrong email or password','::1','8442f48bf9010892055a6372a557dde6a65b86927133e57344b93b9f4314720d','32a46239db8b32a5bd3bcd3aba5620a0d3e3bf5272a2291b52589e2d4c61737e','2026-11-28 14:23:05'),(64,NULL,NULL,'LOGIN_FAILED','User',NULL,'Wrong email or password','::1','32a46239db8b32a5bd3bcd3aba5620a0d3e3bf5272a2291b52589e2d4c61737e','ad8505d3e21004e671dcaf0d1420f778746eb07e1818c4ba3bf00ff92c2961e4','2026-11-28 14:23:05'),(65,15,NULL,'LOGIN_SUCCESS','User',15,'Logged in','::1','ad8505d3e21004e671dcaf0d1420f778746eb07e1818c4ba3bf00ff92c2961e4','52783f8aa83bbc49cbdb140cb283b389feccf2d5bf8381ddf94618f53e0385dc','2026-11-28 14:23:05'),(66,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','52783f8aa83bbc49cbdb140cb283b389feccf2d5bf8381ddf94618f53e0385dc','d0d5c5ddf76baeb069e87c71308a7ca0b9dc1b8526737acd14db26f9aca907bb','2026-11-28 14:23:05'),(67,1,NULL,'USER_STATUS_CHANGED','User',15,'now Inactive','::1','d0d5c5ddf76baeb069e87c71308a7ca0b9dc1b8526737acd14db26f9aca907bb','00c378afcf6e273f6f02e6080ee4a9cb223ebf48be8d5f3506be1b2ebff14f2d','2026-11-28 14:23:05'),(68,15,NULL,'LOGIN_BLOCKED','User',15,'Inactive account','::1','00c378afcf6e273f6f02e6080ee4a9cb223ebf48be8d5f3506be1b2ebff14f2d','a7be57169f8f318e2907726e821500bb96f7e001d2937fa1d2ce7384b4f5a545','2026-11-28 14:23:05'),(69,1,NULL,'USER_STATUS_CHANGED','User',15,'now Active','::1','a7be57169f8f318e2907726e821500bb96f7e001d2937fa1d2ce7384b4f5a545','1fe59c932dfed24d8ce43f684a256cbc7105d319718cf8e252eb74cc7377b41f','2026-11-28 14:23:05'),(70,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','1fe59c932dfed24d8ce43f684a256cbc7105d319718cf8e252eb74cc7377b41f','28bfce834660111f1a378e56bfb6796b779c43265948ff11ec474c9f552e8636','2026-11-28 14:23:06'),(71,2,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','28bfce834660111f1a378e56bfb6796b779c43265948ff11ec474c9f552e8636','eb0a06e8148be3bf8f903b8369abce898b6f7b69595e6c278c15bfc2924d2f0b','2026-11-28 14:23:06'),(72,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','eb0a06e8148be3bf8f903b8369abce898b6f7b69595e6c278c15bfc2924d2f0b','c0f36fb4e6e3d06e05dbdb87767f498e5c6b8ff7838ee1020cd9b80b0f006d58','2026-11-28 14:23:07'),(73,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','c0f36fb4e6e3d06e05dbdb87767f498e5c6b8ff7838ee1020cd9b80b0f006d58','a41ab552a985af943e511e52da167738a152a28fae07d0762c3f494c65789141','2026-11-28 14:23:13'),(74,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','a41ab552a985af943e511e52da167738a152a28fae07d0762c3f494c65789141','3de9f34ad36751b3d183dd653e2bfcdcc299bafb7e874f7544c88a7a06c5ee81','2026-11-28 14:23:13'),(75,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','3de9f34ad36751b3d183dd653e2bfcdcc299bafb7e874f7544c88a7a06c5ee81','5a829f9d10000d0de558d15057c9004be268df08f3dbf072f838d7e558101c23','2026-11-28 14:23:13'),(76,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','5a829f9d10000d0de558d15057c9004be268df08f3dbf072f838d7e558101c23','aabe7ba442bc2ae23ce86af2a267f6cdb2e443ee49ccffb14f05a9314714098a','2026-11-28 14:23:13'),(77,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','aabe7ba442bc2ae23ce86af2a267f6cdb2e443ee49ccffb14f05a9314714098a','47f5ad0d7c7c6df46989c8a1bbace1774bb14559eedb50eaf9a2f5358db54f4c','2026-11-28 14:23:13'),(78,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','47f5ad0d7c7c6df46989c8a1bbace1774bb14559eedb50eaf9a2f5358db54f4c','5cfa1a6f0f2cea266f984721cc8b8a351ce4d0ce0cc69ea597c84453f346c3b2','2026-11-28 14:23:14'),(79,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','5cfa1a6f0f2cea266f984721cc8b8a351ce4d0ce0cc69ea597c84453f346c3b2','a8cba58b8631a7630ffd78615c2dfdaef14c5cf888f23c4dfe8497d7cd8989be','2026-11-28 14:23:14'),(80,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','a8cba58b8631a7630ffd78615c2dfdaef14c5cf888f23c4dfe8497d7cd8989be','74b8e92ae52e57ccb5457f99ed38676706a94c2900fcb707c133c8c60ab3ccb4','2026-11-28 15:20:03'),(81,16,NULL,'USER_REGISTERED','User',16,'Student sign-up','::1','74b8e92ae52e57ccb5457f99ed38676706a94c2900fcb707c133c8c60ab3ccb4','f913faa7cff06353c14f7f9049849e8e746d06b43a776a1b8877c27f33f90bb9','2026-11-28 15:20:04'),(82,1,NULL,'USER_STATUS_CHANGED','User',16,'now Active','::1','f913faa7cff06353c14f7f9049849e8e746d06b43a776a1b8877c27f33f90bb9','33a5f95873d4d5d6c2b1ea87417809e3ebe343c7f63f043a6690ac066c234a52','2026-11-28 15:20:04'),(83,16,NULL,'LOGIN_SUCCESS','User',16,'Logged in','::1','33a5f95873d4d5d6c2b1ea87417809e3ebe343c7f63f043a6690ac066c234a52','e6981adff91343faebb57afad46799e811dc15877eeeea01241dc56e5d74682a','2026-11-28 15:20:04'),(84,16,NULL,'PASSWORD_CHANGE_FAILED','User',16,'Wrong old password','::1','e6981adff91343faebb57afad46799e811dc15877eeeea01241dc56e5d74682a','ff7b49c16a60f1489c743537945f10d612ef1a98908b61017646a99593986585','2026-11-28 15:20:04'),(85,16,NULL,'PASSWORD_CHANGED','User',16,'Changed by the user','::1','ff7b49c16a60f1489c743537945f10d612ef1a98908b61017646a99593986585','d96b664b733df187fe894a95cb2c7735610afe07f9c38934c7568d8c840d157e','2026-11-28 15:20:04'),(86,16,NULL,'LOGIN_FAILED','User',16,'Wrong email or password','::1','d96b664b733df187fe894a95cb2c7735610afe07f9c38934c7568d8c840d157e','1b55b500511f46bf1b5f4ff7677e9275ba0f0e705f23a5e23e194b8148470639','2026-11-28 15:20:04'),(87,16,NULL,'LOGIN_SUCCESS','User',16,'Logged in','::1','1b55b500511f46bf1b5f4ff7677e9275ba0f0e705f23a5e23e194b8148470639','5f0f975758c68212a0577c2ceeafd899d1c203e1155d2fa8e2db3c35fe63db22','2026-11-28 15:20:04'),(88,16,NULL,'LOGOUT','User',16,'Logged out','::1','5f0f975758c68212a0577c2ceeafd899d1c203e1155d2fa8e2db3c35fe63db22','e9b40e6dd052e3e0a1674abe34cb646340ac9d2792208780f575febaadefbbee','2026-11-28 15:20:05'),(89,16,NULL,'LOGIN_FAILED','User',16,'Wrong email or password','::1','e9b40e6dd052e3e0a1674abe34cb646340ac9d2792208780f575febaadefbbee','5eef2fd13ca6f2277d0a654784dcc4e08d857f46cd750de87720d27653bde706','2026-11-28 15:20:05'),(90,16,NULL,'LOGIN_FAILED','User',16,'Wrong email or password','::1','5eef2fd13ca6f2277d0a654784dcc4e08d857f46cd750de87720d27653bde706','90998a584e4ba054f91d0ba5bf78bbb60a4ddb9468e825f9ed9ca0cbf48c8252','2026-11-28 15:20:05'),(91,16,NULL,'LOGIN_FAILED','User',16,'Wrong email or password','::1','90998a584e4ba054f91d0ba5bf78bbb60a4ddb9468e825f9ed9ca0cbf48c8252','204ce5028b9a10cff82febc67bab4bb411e77e82b1e63f08b24eeb6ddbb7b847','2026-11-28 15:20:05'),(92,16,NULL,'LOGIN_FAILED','User',16,'Wrong email or password','::1','204ce5028b9a10cff82febc67bab4bb411e77e82b1e63f08b24eeb6ddbb7b847','6aa7ea070dce32e34fa815812d890534a614deb7c7f19f495705150242f990ab','2026-11-28 15:20:05'),(93,16,NULL,'ACCOUNT_LOCKED','User',16,'Locked for 15 minutes after 5 wrong passwords','::1','6aa7ea070dce32e34fa815812d890534a614deb7c7f19f495705150242f990ab','c0aff3c8a89e4df7a274188c08854c9d1a68ac5f9b313a9e6cfe58087da696d1','2026-11-28 15:20:05'),(94,16,NULL,'LOGIN_FAILED','User',16,'Wrong email or password','::1','c0aff3c8a89e4df7a274188c08854c9d1a68ac5f9b313a9e6cfe58087da696d1','eb0841791c5669868e7b2ecea713fba722dc209f4b20632eb2a6cc2b468c2c33','2026-11-28 15:20:05'),(95,16,NULL,'LOGIN_BLOCKED','User',16,'Account is locked','::1','eb0841791c5669868e7b2ecea713fba722dc209f4b20632eb2a6cc2b468c2c33','9ed3ea06eafa9e9144a2d81961068e427352ba26ef7e89070f36e00079f14446','2026-11-28 15:20:05'),(96,1,NULL,'USER_PASSWORD_RESET','User',16,'Password reset by admin','::1','9ed3ea06eafa9e9144a2d81961068e427352ba26ef7e89070f36e00079f14446','2d7e8057018328e1811d9d035fc2293b9ba2675cddc91968a4a92a43ef715c08','2026-11-28 15:20:05'),(97,16,NULL,'LOGIN_SUCCESS','User',16,'Logged in','::1','2d7e8057018328e1811d9d035fc2293b9ba2675cddc91968a4a92a43ef715c08','9eccaa2bebcb7e9a526e15233a315abda7403a2bfb07b5b1fa778d18abb69081','2026-11-28 15:20:05'),(98,1,NULL,'USER_STATUS_CHANGED','User',16,'now Inactive','::1','9eccaa2bebcb7e9a526e15233a315abda7403a2bfb07b5b1fa778d18abb69081','31960da631b92d105b2dc95b702a21c6ca9fc54c25de705cd60b007212a2d81a','2026-11-28 15:20:06'),(99,17,NULL,'USER_REGISTERED','User',17,'Student sign-up','::1','31960da631b92d105b2dc95b702a21c6ca9fc54c25de705cd60b007212a2d81a','5d400177be921bd10b86f31c4eed8fd1b9d7882fbee73aaaf786772c3cb14a4b','2026-11-28 15:20:56'),(100,17,NULL,'LOGIN_FAILED','User',17,'Wrong email or password','::1','5d400177be921bd10b86f31c4eed8fd1b9d7882fbee73aaaf786772c3cb14a4b','0da5dbb5017c25745be6f45753458be5fe915c668acd3471516bbd26efa59320','2026-11-28 15:20:56'),(101,NULL,NULL,'LOGIN_FAILED','User',NULL,'Wrong email or password','::1','0da5dbb5017c25745be6f45753458be5fe915c668acd3471516bbd26efa59320','1333bef73147e28b88deea2b53ba6367415ea1bf4d8462a5cdedcd019f1f22b1','2026-11-28 15:20:57'),(102,18,NULL,'USER_REGISTERED','User',18,'Student sign-up','::1','1333bef73147e28b88deea2b53ba6367415ea1bf4d8462a5cdedcd019f1f22b1','95ade923c022701a917bab74209c95ada56e58649e03aaafb7985581a1b719eb','2026-11-28 15:23:54'),(103,18,NULL,'LOGIN_FAILED','User',18,'Wrong email or password','::1','95ade923c022701a917bab74209c95ada56e58649e03aaafb7985581a1b719eb','22b98543766b595f36985f48224eee97791ffab4e2ae3824e9e45d1e60122d25','2026-11-28 15:23:54'),(104,NULL,NULL,'LOGIN_FAILED','User',NULL,'Wrong email or password','::1','22b98543766b595f36985f48224eee97791ffab4e2ae3824e9e45d1e60122d25','0ed39f77ab0c0c90d91164f68b151b4b7d33bd9a4f2f02acd0a724ffc3064c4f','2026-11-28 15:23:54'),(105,18,NULL,'LOGIN_BLOCKED','User',18,'Inactive account','::1','0ed39f77ab0c0c90d91164f68b151b4b7d33bd9a4f2f02acd0a724ffc3064c4f','b07eb31c8a2a8a42c00e29d2ef8e4e0565093e16e33c0dc3429893cd6f5dbed4','2026-11-28 15:23:54'),(106,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','b07eb31c8a2a8a42c00e29d2ef8e4e0565093e16e33c0dc3429893cd6f5dbed4','55da54a93f98a12b12b5c2ab85c20b4981b0f7e0160e773982f7a47e22ba765e','2026-11-28 15:23:54'),(107,1,NULL,'USER_STATUS_CHANGED','User',18,'now Active','::1','55da54a93f98a12b12b5c2ab85c20b4981b0f7e0160e773982f7a47e22ba765e','1de14c8ae824406d4263ab6502661a6b60bafb5733ac6651d801ba70bd52fb87','2026-11-28 15:23:54'),(108,18,NULL,'LOGIN_SUCCESS','User',18,'Logged in','::1','1de14c8ae824406d4263ab6502661a6b60bafb5733ac6651d801ba70bd52fb87','d9f370ef01140aa1960c1b7730a5f821eb34600f90d87ee8c3918daf836a312c','2026-11-28 15:23:54'),(109,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','d9f370ef01140aa1960c1b7730a5f821eb34600f90d87ee8c3918daf836a312c','39f2e3a64327e2e948cf5537c43aad69f7b053d9ffd84daa525bea64a1873dd6','2026-11-28 15:23:54'),(110,1,NULL,'USER_STATUS_CHANGED','User',18,'now Inactive','::1','39f2e3a64327e2e948cf5537c43aad69f7b053d9ffd84daa525bea64a1873dd6','b8202950645a3090561f6a55b2f0ebd78e80ba1b05b095b35062c44edb9cb1d7','2026-11-28 15:23:54'),(111,18,NULL,'LOGIN_BLOCKED','User',18,'Inactive account','::1','b8202950645a3090561f6a55b2f0ebd78e80ba1b05b095b35062c44edb9cb1d7','1ac65bd81e85551bfa3e0f2d660065528c7f9f21a57ec177722d2e6626b15278','2026-11-28 15:23:55'),(112,1,NULL,'USER_STATUS_CHANGED','User',18,'now Active','::1','1ac65bd81e85551bfa3e0f2d660065528c7f9f21a57ec177722d2e6626b15278','f92d47490c1815cfd4531cd30f71b40411e7ba26be22b35c6de331caebb96f26','2026-11-28 15:23:55'),(113,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','f92d47490c1815cfd4531cd30f71b40411e7ba26be22b35c6de331caebb96f26','d9196d708648331d9469b73c74ee2c4b14116d67a641e3f42d8024be024b8145','2026-11-28 15:23:55'),(114,2,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','d9196d708648331d9469b73c74ee2c4b14116d67a641e3f42d8024be024b8145','e0e142f042c752112883981055b167bb92178bf55cfebe28d4e35d70011d2fc9','2026-11-28 15:23:56'),(115,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','e0e142f042c752112883981055b167bb92178bf55cfebe28d4e35d70011d2fc9','b3e4863d2d57471219689713fb28c7be7f1853788e3876b4048cf483af84900a','2026-11-28 15:23:56'),(116,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','b3e4863d2d57471219689713fb28c7be7f1853788e3876b4048cf483af84900a','3038448169a68f6446c75e3d93c0ecf8cbfbb29b7e9da5e95ada1c1934b04391','2026-11-28 15:23:56'),(117,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','3038448169a68f6446c75e3d93c0ecf8cbfbb29b7e9da5e95ada1c1934b04391','5f66450433842243f6f9fa301d4cf94bed982030834e5937039fe94e64589fe5','2026-11-28 15:23:56'),(118,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','5f66450433842243f6f9fa301d4cf94bed982030834e5937039fe94e64589fe5','91e81e41746ab98aa26a04b4c474e29ad9fa95128fe0ad667b00df0af62ec154','2026-11-28 15:23:56'),(119,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','91e81e41746ab98aa26a04b4c474e29ad9fa95128fe0ad667b00df0af62ec154','7c170f081a956f2a33277f2ad704de2719279c252f54d52f2e3e0a2934678fb3','2026-11-28 15:23:56'),(120,3,NULL,'COURSE_ASSIGNED','Assignment',5,'course 28, faculty 2, semester 2','::1','7c170f081a956f2a33277f2ad704de2719279c252f54d52f2e3e0a2934678fb3','2b52041ab47aa42cda86e92ba54d427fbd58fb6fb83a4e3c632afb69879c1245','2026-11-28 15:23:57'),(121,3,NULL,'COURSE_UNASSIGNED','Assignment',5,'Assignment removed','::1','2b52041ab47aa42cda86e92ba54d427fbd58fb6fb83a4e3c632afb69879c1245','ceb17b111e576ccb6c19c0849200d6bcbb133b9b6e615f5cae223fc9de5f4051','2026-11-28 15:23:57'),(122,1,NULL,'LOGIN_SUCCESS','User',1,'Logged in','::1','ceb17b111e576ccb6c19c0849200d6bcbb133b9b6e615f5cae223fc9de5f4051','d4d98a852cca362e098a5855402e76c8cce806989f3f99870ab3239dfab30db1','2026-11-28 15:25:01'),(123,2,NULL,'LOGIN_SUCCESS','User',2,'Logged in','::1','d4d98a852cca362e098a5855402e76c8cce806989f3f99870ab3239dfab30db1','09a7b99d52e1f270e2c57104ba9ff3cc06157ac233d3ebfab8f5d3f7b485519f','2026-11-28 15:25:01'),(124,3,NULL,'LOGIN_SUCCESS','User',3,'Logged in','::1','09a7b99d52e1f270e2c57104ba9ff3cc06157ac233d3ebfab8f5d3f7b485519f','f6b0fc10e06b523fdf10fdadd7b9cfc805844266a8ec01671b69a4a5b2423b18','2026-11-28 15:25:01'),(125,4,NULL,'LOGIN_SUCCESS','User',4,'Logged in','::1','f6b0fc10e06b523fdf10fdadd7b9cfc805844266a8ec01671b69a4a5b2423b18','e19a41c6c124bfd19eb3fe8c369029989ad36d75d1f994f095a0bc1c334e31f9','2026-11-28 15:25:01'),(126,5,NULL,'LOGIN_SUCCESS','User',5,'Logged in','::1','e19a41c6c124bfd19eb3fe8c369029989ad36d75d1f994f095a0bc1c334e31f9','c5ccffbff047aaeefe26ff2d7fe5cf3933c60fd1e1b3e9e190d343ab0bf5419b','2026-11-28 15:25:01'),(127,3,NULL,'PAPER_VERIFIED','Paper',6,'verified=true','::1','c5ccffbff047aaeefe26ff2d7fe5cf3933c60fd1e1b3e9e190d343ab0bf5419b','7f1968de950dca8e2809d48e9abc058159984c9d4bb471d698e09a25dad174d5','2026-11-28 15:25:01'),(128,3,NULL,'PAPER_DOWNLOADED','Paper',6,'PDF opened','::1','7f1968de950dca8e2809d48e9abc058159984c9d4bb471d698e09a25dad174d5','16314f86f6cf6085b9abc528876818af4ba7583faf80d3d83af19fb8af97e3ae','2026-11-28 15:25:02');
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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `blockchain_transactions`
--

LOCK TABLES `blockchain_transactions` WRITE;
/*!40000 ALTER TABLE `blockchain_transactions` DISABLE KEYS */;
INSERT INTO `blockchain_transactions` VALUES (1,'ac9b6d6e7ec4418f0eb334beee6e568ea36f8251946d16d2a0eab5bdfd92f1e4','Paper',6,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289',1,'LocalHashChain',NULL,'Confirmed',2,'2026-11-08 00:01:40','2026-11-08 00:01:40'),(2,'0222ca9f1e357b67a8e5b2b8779fa6d23fd41ae478fea5570e168f13bdbb709d','Paper',6,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289',2,'LocalHashChain',NULL,'Confirmed',3,'2026-11-08 00:03:15','2026-11-08 00:03:15'),(3,'a962a79e439fbbbdafdb24b68c43f146c23b81721b433460591f678b132521e6','Attendance',1,'0359d7c02f8727422fbe75e5fb84b72b87db29d3d6482db7544d59bd0634f770',3,'LocalHashChain',NULL,'Confirmed',7,'2026-11-11 05:10:01','2026-11-11 05:10:01');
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
) ENGINE=InnoDB AUTO_INCREMENT=257 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clo_plo_mapping`
--

LOCK TABLES `clo_plo_mapping` WRITE;
/*!40000 ALTER TABLE `clo_plo_mapping` DISABLE KEYS */;
INSERT INTO `clo_plo_mapping` VALUES (1,1,1,'2026-11-05 17:42:31'),(2,2,2,'2026-11-05 17:42:31'),(3,3,3,'2026-11-05 17:42:31'),(4,4,2,'2026-11-07 01:24:08'),(5,5,2,'2026-11-07 01:24:08'),(6,6,2,'2026-11-07 01:24:08'),(7,7,2,'2026-11-07 01:24:08'),(8,8,4,'2026-11-07 01:24:08'),(9,9,5,'2026-11-07 01:24:08'),(10,10,6,'2026-11-07 01:24:08'),(11,11,1,'2026-11-07 01:24:08'),(12,12,2,'2026-11-07 01:24:08'),(13,13,4,'2026-11-07 01:24:08'),(14,14,2,'2026-11-07 01:24:08'),(15,15,4,'2026-11-07 01:24:08'),(16,16,5,'2026-11-07 01:24:08'),(17,17,6,'2026-11-07 01:24:08'),(18,18,1,'2026-11-07 01:24:08'),(19,19,10,'2026-11-07 01:24:08'),(20,20,9,'2026-11-07 01:24:08'),(21,21,2,'2026-11-07 01:24:08'),(22,22,1,'2026-11-07 01:24:08'),(23,23,2,'2026-11-07 01:24:08'),(24,24,2,'2026-11-07 01:24:08'),(25,25,4,'2026-11-07 01:24:08'),(26,26,5,'2026-11-07 01:24:08'),(27,27,6,'2026-11-07 01:24:08'),(28,28,1,'2026-11-07 01:24:08'),(29,29,3,'2026-11-07 01:24:08'),(30,30,7,'2026-11-07 01:24:08'),(31,31,6,'2026-11-07 01:24:08'),(32,32,1,'2026-11-07 01:24:08'),(33,33,10,'2026-11-07 01:24:08'),(34,34,10,'2026-11-07 01:24:08'),(35,35,1,'2026-11-07 01:24:08'),(36,36,1,'2026-11-07 01:24:08'),(37,37,2,'2026-11-07 01:24:08'),(38,38,1,'2026-11-07 01:24:08'),(39,39,7,'2026-11-07 01:24:08'),(40,40,1,'2026-11-07 01:24:08'),(41,41,6,'2026-11-07 01:24:08'),(42,42,2,'2026-11-07 01:24:08'),(43,43,2,'2026-11-07 01:24:08'),(44,44,2,'2026-11-07 01:24:08'),(45,45,2,'2026-11-07 01:24:08'),(46,46,4,'2026-11-07 01:24:08'),(47,47,5,'2026-11-07 01:24:08'),(48,48,6,'2026-11-07 01:24:08'),(49,49,1,'2026-11-07 01:24:08'),(50,50,2,'2026-11-07 01:24:08'),(51,51,2,'2026-11-07 01:24:08'),(52,52,2,'2026-11-07 01:24:08'),(53,53,2,'2026-11-07 01:24:08'),(54,54,2,'2026-11-07 01:24:08'),(55,55,1,'2026-11-07 01:24:08'),(56,56,2,'2026-11-07 01:24:08'),(57,57,2,'2026-11-07 01:24:08'),(58,58,1,'2026-11-07 01:24:08'),(59,59,10,'2026-11-07 01:24:08'),(60,60,10,'2026-11-07 01:24:08'),(61,61,1,'2026-11-07 01:24:08'),(62,62,1,'2026-11-07 01:24:08'),(63,63,2,'2026-11-07 01:24:08'),(64,64,2,'2026-11-07 01:24:08'),(65,65,2,'2026-11-07 01:24:08'),(66,66,2,'2026-11-07 01:24:08'),(67,67,2,'2026-11-07 01:24:08'),(68,68,4,'2026-11-07 01:24:08'),(69,69,5,'2026-11-07 01:24:08'),(70,70,6,'2026-11-07 01:24:08'),(71,71,1,'2026-11-07 01:24:08'),(72,72,2,'2026-11-07 01:24:08'),(73,73,2,'2026-11-07 01:24:08'),(74,74,1,'2026-11-07 01:24:08'),(75,75,10,'2026-11-07 01:24:08'),(76,76,8,'2026-11-07 01:24:08'),(77,77,9,'2026-11-07 01:24:08'),(78,78,10,'2026-11-07 01:24:08'),(79,79,8,'2026-11-07 01:24:08'),(80,80,2,'2026-11-07 01:24:08'),(81,81,3,'2026-11-07 01:24:08'),(82,82,4,'2026-11-07 01:24:08'),(83,83,4,'2026-11-07 01:24:08'),(84,84,2,'2026-11-07 01:24:08'),(85,85,4,'2026-11-07 01:24:08'),(86,86,5,'2026-11-07 01:24:08'),(87,87,6,'2026-11-07 01:24:08'),(88,88,2,'2026-11-07 01:24:08'),(89,89,3,'2026-11-07 01:24:08'),(90,90,3,'2026-11-07 01:24:08'),(91,91,2,'2026-11-07 01:24:08'),(92,92,4,'2026-11-07 01:24:08'),(93,93,5,'2026-11-07 01:24:08'),(94,94,6,'2026-11-07 01:24:08'),(95,95,1,'2026-11-07 01:24:08'),(96,96,2,'2026-11-07 01:24:08'),(97,97,3,'2026-11-07 01:24:08'),(98,98,2,'2026-11-07 01:24:08'),(99,99,3,'2026-11-07 01:24:08'),(100,100,3,'2026-11-07 01:24:08'),(101,101,2,'2026-11-07 01:24:08'),(102,102,4,'2026-11-07 01:24:08'),(103,103,5,'2026-11-07 01:24:08'),(104,104,6,'2026-11-07 01:24:08'),(105,105,2,'2026-11-07 01:24:08'),(106,106,2,'2026-11-07 01:24:08'),(107,107,3,'2026-11-07 01:24:08'),(108,108,2,'2026-11-07 01:24:08'),(109,109,4,'2026-11-07 01:24:08'),(110,110,5,'2026-11-07 01:24:08'),(111,111,6,'2026-11-07 01:24:08'),(112,112,2,'2026-11-07 01:24:08'),(113,113,2,'2026-11-07 01:24:08'),(114,114,2,'2026-11-07 01:24:08'),(115,115,2,'2026-11-07 01:24:08'),(116,116,4,'2026-11-07 01:24:08'),(117,117,5,'2026-11-07 01:24:08'),(118,118,6,'2026-11-07 01:24:08'),(119,119,1,'2026-11-07 01:24:08'),(120,120,2,'2026-11-07 01:24:08'),(121,121,2,'2026-11-07 01:24:08'),(122,122,1,'2026-11-07 01:24:08'),(123,123,2,'2026-11-07 01:24:08'),(124,124,3,'2026-11-07 01:24:08'),(125,125,1,'2026-11-07 01:24:08'),(126,126,8,'2026-11-07 01:24:08'),(127,127,3,'2026-11-07 01:24:08'),(128,128,10,'2026-11-07 01:24:08'),(129,129,8,'2026-11-07 01:24:08'),(130,130,8,'2026-11-07 01:24:08'),(131,131,2,'2026-11-07 01:24:08'),(132,132,3,'2026-11-07 01:24:08'),(133,133,2,'2026-11-07 01:24:08'),(134,134,2,'2026-11-07 01:24:08'),(135,135,4,'2026-11-07 01:24:08'),(136,136,5,'2026-11-07 01:24:08'),(137,137,6,'2026-11-07 01:24:08'),(138,138,2,'2026-11-07 01:24:08'),(139,139,3,'2026-11-07 01:24:08'),(140,140,3,'2026-11-07 01:24:08'),(141,141,2,'2026-11-07 01:24:08'),(142,142,4,'2026-11-07 01:24:08'),(143,143,5,'2026-11-07 01:24:08'),(144,144,6,'2026-11-07 01:24:08'),(145,145,2,'2026-11-07 01:24:08'),(146,146,2,'2026-11-07 01:24:08'),(147,147,2,'2026-11-07 01:24:08'),(148,148,2,'2026-11-07 01:24:08'),(149,149,3,'2026-11-07 01:24:08'),(150,150,3,'2026-11-07 01:24:08'),(151,151,2,'2026-11-07 01:24:08'),(152,152,4,'2026-11-07 01:24:08'),(153,153,5,'2026-11-07 01:24:08'),(154,154,6,'2026-11-07 01:24:08'),(155,155,1,'2026-11-07 01:24:08'),(156,156,2,'2026-11-07 01:24:08'),(157,157,2,'2026-11-07 01:24:08'),(158,158,1,'2026-11-07 01:24:08'),(159,159,1,'2026-11-07 01:24:08'),(160,160,3,'2026-11-07 01:24:08'),(161,161,1,'2026-11-07 01:24:08'),(162,162,7,'2026-11-07 01:24:08'),(163,163,2,'2026-11-07 01:24:08'),(164,164,6,'2026-11-07 01:24:08'),(165,165,2,'2026-11-07 01:24:08'),(166,166,2,'2026-11-07 01:24:08'),(167,167,2,'2026-11-07 01:24:08'),(168,168,2,'2026-11-07 01:24:08'),(169,169,4,'2026-11-07 01:24:08'),(170,170,5,'2026-11-07 01:24:08'),(171,171,6,'2026-11-07 01:24:08'),(172,172,2,'2026-11-07 01:24:08'),(173,173,2,'2026-11-07 01:24:08'),(174,174,3,'2026-11-07 01:24:08'),(175,175,2,'2026-11-07 01:24:08'),(176,176,4,'2026-11-07 01:24:08'),(177,177,5,'2026-11-07 01:24:08'),(178,178,6,'2026-11-07 01:24:08'),(179,179,2,'2026-11-07 01:24:08'),(180,180,4,'2026-11-07 01:24:08'),(181,181,4,'2026-11-07 01:24:08'),(182,182,2,'2026-11-07 01:24:08'),(183,183,4,'2026-11-07 01:24:08'),(184,184,5,'2026-11-07 01:24:08'),(185,185,6,'2026-11-07 01:24:08'),(186,186,1,'2026-11-07 01:24:08'),(187,187,2,'2026-11-07 01:24:08'),(188,188,2,'2026-11-07 01:24:08'),(189,189,2,'2026-11-07 01:24:08'),(190,190,4,'2026-11-07 01:24:08'),(191,191,3,'2026-11-07 01:24:08'),(192,192,2,'2026-11-07 01:24:08'),(193,193,4,'2026-11-07 01:24:08'),(194,194,5,'2026-11-07 01:24:08'),(195,195,6,'2026-11-07 01:24:08'),(196,196,2,'2026-11-07 01:24:08'),(197,197,3,'2026-11-07 01:24:08'),(198,198,3,'2026-11-07 01:24:08'),(199,199,2,'2026-11-07 01:24:08'),(200,200,4,'2026-11-07 01:24:08'),(201,201,5,'2026-11-07 01:24:08'),(202,202,6,'2026-11-07 01:24:08'),(203,203,1,'2026-11-07 01:24:08'),(204,204,2,'2026-11-07 01:24:08'),(205,205,3,'2026-11-07 01:24:08'),(206,206,4,'2026-11-07 01:24:08'),(207,207,7,'2026-11-07 01:24:08'),(208,208,8,'2026-11-07 01:24:08'),(209,209,6,'2026-11-07 01:24:08'),(210,210,9,'2026-11-07 01:24:08'),(211,211,2,'2026-11-07 01:24:08'),(212,212,4,'2026-11-07 01:24:08'),(213,213,3,'2026-11-07 01:24:08'),(214,214,2,'2026-11-07 01:24:08'),(215,215,4,'2026-11-07 01:24:08'),(216,216,5,'2026-11-07 01:24:08'),(217,217,6,'2026-11-07 01:24:08'),(218,218,1,'2026-11-07 01:24:08'),(219,219,2,'2026-11-07 01:24:08'),(220,220,3,'2026-11-07 01:24:08'),(221,221,2,'2026-11-07 01:24:08'),(222,222,4,'2026-11-07 01:24:08'),(223,223,5,'2026-11-07 01:24:08'),(224,224,6,'2026-11-07 01:24:08'),(225,225,2,'2026-11-07 01:24:08'),(226,226,3,'2026-11-07 01:24:08'),(227,227,5,'2026-11-07 01:24:08'),(228,228,2,'2026-11-07 01:24:08'),(229,229,4,'2026-11-07 01:24:09'),(230,230,5,'2026-11-07 01:24:09'),(231,231,6,'2026-11-07 01:24:09'),(232,232,2,'2026-11-07 01:24:09'),(233,233,3,'2026-11-07 01:24:09'),(234,234,4,'2026-11-07 01:24:09'),(235,235,5,'2026-11-07 01:24:09'),(236,236,4,'2026-11-07 01:24:09'),(237,237,4,'2026-11-07 01:24:09'),(238,238,4,'2026-11-07 01:24:09'),(239,239,7,'2026-11-07 01:24:09'),(240,240,7,'2026-11-07 01:24:09'),(241,241,9,'2026-11-07 01:24:09'),(242,242,6,'2026-11-07 01:24:09'),(243,243,10,'2026-11-07 01:24:09'),(244,244,1,'2026-11-07 01:24:09'),(245,245,1,'2026-11-07 01:24:09'),(246,246,3,'2026-11-07 01:24:09'),(247,247,2,'2026-11-07 01:24:09'),(248,248,4,'2026-11-07 01:24:09'),(249,249,5,'2026-11-07 01:24:09'),(250,250,6,'2026-11-07 01:24:09'),(251,251,2,'2026-11-07 01:24:09'),(252,252,3,'2026-11-07 01:24:09'),(253,253,5,'2026-11-07 01:24:09'),(254,254,2,'2026-11-07 01:24:09'),(255,255,3,'2026-11-07 01:24:09'),(256,256,3,'2026-11-07 01:24:09');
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
) ENGINE=InnoDB AUTO_INCREMENT=257 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clos`
--

LOCK TABLES `clos` WRITE;
/*!40000 ALTER TABLE `clos` DISABLE KEYS */;
INSERT INTO `clos` VALUES (1,3,'CLO1','Explain fundamental concepts and technologies used in web engineering',NULL,NULL,'2026-11-05 17:42:31'),(2,3,'CLO2','Design and develop functional web applications using appropriate technologies',NULL,NULL,'2026-11-05 17:42:31'),(3,3,'CLO3','Apply web engineering techniques to develop and evaluate web-based solutions',NULL,NULL,'2026-11-05 17:42:31'),(4,6,'CLO1','Demonstrate basic programming concepts for problem analysis.','C2',NULL,'2026-11-07 01:24:08'),(5,6,'CLO2','Demonstrate conditional and repetitive structures for program development.','C2',NULL,'2026-11-07 01:24:08'),(6,6,'CLO3','Implement concepts of modular design, file handling, and pointers to solve real world problems.','C3',NULL,'2026-11-07 01:24:08'),(7,7,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ Principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(8,7,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(9,7,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(10,7,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(11,8,'CLO1','Define various types and components of computer by recalling fundamental computing concepts essential for practical application in the course.','C1',NULL,'2026-11-07 01:24:08'),(12,8,'CLO2','Explain various software categories to demonstrate students’ comprehension of software diversity and its pivotal role within the domain of information and communication technologies.','C2',NULL,'2026-11-07 01:24:08'),(13,8,'CLO3','Demonstrate foundational principles pertaining to computer networks, database management, and computer security to develop practical insights into information technology utilization.','C3',NULL,'2026-11-07 01:24:08'),(14,9,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ Principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(15,9,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(16,9,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(17,9,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities,','A2',NULL,'2026-11-07 01:24:08'),(18,10,'CLO1','Explain basic concepts of Islam, their importance and impact on society in the light of guidance provided by Quran and Sunnah','C2',NULL,'2026-11-07 01:24:08'),(19,10,'CLO2','Demonstrate the challenges of modern science and contemporary world','C2',NULL,'2026-11-07 01:24:08'),(20,10,'CLO3','Relate Islamic Ethics and code of personal practice in social life','C2',NULL,'2026-11-07 01:24:08'),(21,11,'CLO1','Apply acquired knowledge to solve series and parallel resistor networks by using KVL and KCL','C3',NULL,'2026-11-07 01:24:08'),(22,11,'CLO2','Describe the basic operation and working of semiconductor devices to express its main ideas','C2',NULL,'2026-11-07 01:24:08'),(23,11,'CLO3','Apply acquired knowledge to solve circuits which consists of semiconductor devices','C3',NULL,'2026-11-07 01:24:08'),(24,12,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(25,12,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(26,12,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(27,12,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(28,13,'CLO1','Classification of different parts of a sentence (Parts of speech, Phrase, Clause) to understand the basic knowledge about sentence structure','C2',NULL,'2026-11-07 01:24:08'),(29,13,'CLO2','Change the voice and narration of the sentences to learn language flexibility and communicate effectively.','C2',NULL,'2026-11-07 01:24:08'),(30,13,'CLO3','Use English vocabulary and skills in writing paragraphs, essays, letters and applications','C3',NULL,'2026-11-07 01:24:08'),(31,13,'CLO4','Participate in dialogue and volunteer to tell a story to be confidant and effective speaker.','A2',NULL,'2026-11-07 01:24:08'),(32,14,'CLO1','Discuss Pakistan’s historical perspective; ideological basis; environmental outlook; political and constitutional developments; contemporary and future Pakistan.','C2',NULL,'2026-11-07 01:24:08'),(33,14,'CLO2','Apply the guiding principle driven out from study of Pakistan’s history; ideology; environment; politics; constitutional developments; social and economic challenges in fulfilment of Pakistan’s Vision 2025 with special reference to the role of Pakistani youth.','C3',NULL,'2026-11-07 01:24:08'),(34,14,'CLO3','Analyze the impact based social activism to enable students play their respective role in development of prosperous Pakistan alongside their personal growth.','C4',NULL,'2026-11-07 01:24:08'),(35,15,'CLO1','Understand the concepts of sets, binary operations, and number theory a line, curves, functions, and be able to draw the graphs.','C2',NULL,'2026-11-07 01:24:08'),(36,15,'CLO2','Evaluate the limits, continuity, differentiation','C3',NULL,'2026-11-07 01:24:08'),(37,15,'CLO3','Evaluate the limits, continuity, differentiation, and Integration.','C3',NULL,'2026-11-07 01:24:08'),(38,16,'CLO1','Illustrate basic concepts , types, principles and benefits of effective communication to discuss its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(39,16,'CLO2','Apply different techniques to compose a memos, emails, and to make a precis or summary of given passage','C3',NULL,'2026-11-07 01:24:08'),(40,16,'CLO3','Explain different steps and strategies for effective presentation','C2',NULL,'2026-11-07 01:24:08'),(41,16,'CLO4','Participate in class presentations and volunteer to share knowledge in the class individually or as a group member to be confident and effective participant for delivery of an oral message.','A2',NULL,'2026-11-07 01:24:08'),(42,17,'CLO1','Explain basic concepts of object- oriented paradigm for solving programming problems','C2',NULL,'2026-11-07 01:24:08'),(43,17,'CLO2','Identify the objects and their relationships for applying object-oriented concepts.','C3',NULL,'2026-11-07 01:24:08'),(44,17,'CLO3','Develop object-oriented solutions for building small systems','C3',NULL,'2026-11-07 01:24:08'),(45,18,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(46,18,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(47,18,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(48,18,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(49,19,'CLO1','Outline the elements of propositional logic to interpret its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(50,19,'CLO2','Solve problems by applying the concepts of sets, functions, relations and counting principles.','C3',NULL,'2026-11-07 01:24:08'),(51,19,'CLO3','Make Use of acquired knowledge of graphs and trees to discover their relationships using practical examples.','C3',NULL,'2026-11-07 01:24:08'),(52,20,'CLO1','Demonstrate the understanding of the software engineering concepts, principles, and process flow of the SDLC to organize, compare, translate, and interpret the software development ideas.','C2',NULL,'2026-11-07 01:24:08'),(53,20,'CLO2','Apply the acquired software development methodologies knowledge to new situations by applying facts, techniques and rules in a different way.','C3',NULL,'2026-11-07 01:24:08'),(54,20,'CLO3','Demonstrate the different aspects of project management to produce secure quality software.','C2',NULL,'2026-11-07 01:24:08'),(55,21,'CLO1','Apply the concepts of Graphs of Functions, limits and continuity to solve problems','C3',NULL,'2026-11-07 01:24:08'),(56,21,'CLO2','Apply the acquired knowledge of derivation, maxima, and minima to solve real world problems.','C3',NULL,'2026-11-07 01:24:08'),(57,21,'CLO3','Solve the problems related to integration, and conic section','C3',NULL,'2026-11-07 01:24:08'),(58,22,'CLO1','Demonstrate enhanced knowledge of the basis of the ideology of Pakistan with special reference to the contributions of the founding fathers of Pakistan.','C2',NULL,'2026-11-07 01:24:08'),(59,22,'CLO2','Demonstrate fundamental knowledge about the Constitution of Pakistan 1973 and its evolution with special reference to state structure.','C2',NULL,'2026-11-07 01:24:08'),(60,22,'CLO3','Explain about the guiding principles on rights and responsibilities of Pakistani citizens as enshrined in the Constitution of Pakistan 1973.','C2',NULL,'2026-11-07 01:24:08'),(61,23,'CLO1','Understand the concepts of System Linear Equations and operation of matrices','C2',NULL,'2026-11-07 01:24:08'),(62,23,'CLO2','Solve the Homogeneous and nonhomogeneous Systems of Equations','C3',NULL,'2026-11-07 01:24:08'),(63,23,'CLO3','Understand the concepts of vectors and fields.','C2',NULL,'2026-11-07 01:24:08'),(64,24,'CLO1','Explain well known linear data structures to solve computing problems','C2',NULL,'2026-11-07 01:24:08'),(65,24,'CLO2','Apply well known algorithms: searching and sorting algorithms to new situations based on the requirements','C3',NULL,'2026-11-07 01:24:08'),(66,24,'CLO3','Explain strategies for efficient storage of data with non-linear data structures and analysis of the respective algorithms to develop small systems','C2',NULL,'2026-11-07 01:24:08'),(67,25,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(68,25,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(69,25,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(70,25,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(71,26,'CLO1','Demonstrate the understanding of matrix representation to solve systems of linear equations.','C2',NULL,'2026-11-07 01:24:08'),(72,26,'CLO2','Apply the basic knowledge of vector spaces, eigenvalue, and eigenvectors for problem-solving.','C3',NULL,'2026-11-07 01:24:08'),(73,26,'CLO3','Apply various direct and iterative methods to solve a system of linear equations.','C3',NULL,'2026-11-07 01:24:08'),(74,27,'CLO1','Explain key components of Psychology to state its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(75,27,'CLO2','Explain acquired psychological concepts and describe how they relate to academic and personal life.','C2',NULL,'2026-11-07 01:24:08'),(76,27,'CLO3','Demonstrate psychological concepts and techniques to solve practical problems of society.','C2',NULL,'2026-11-07 01:24:08'),(77,28,'CLO1','Explain various terms in Computer and General Ethics.','C2',NULL,'2026-11-07 01:24:08'),(78,28,'CLO2','Identify ethical issues that arise in software design, development practices, and software deployment.','C3',NULL,'2026-11-07 01:24:08'),(79,28,'CLO3','Apply the IEEE / ACM code of ethics on various situations.','C3',NULL,'2026-11-07 01:24:08'),(80,29,'CLO1','Apply the concepts of number systems, binary codes, and Boolean algebra to interrelate with a basic understanding of Boolean function, logic diagram, and truth table','C3',NULL,'2026-11-07 01:24:08'),(81,29,'CLO2','Analyze the given Boolean function using Boolean algebraic and K-map simplification methods for different logic implementation requirements','C4',NULL,'2026-11-07 01:24:08'),(82,29,'CLO3','Design Combinational and Clocked- sequential logic circuits for the given functional specification.','C5',NULL,'2026-11-07 01:24:08'),(83,29,'CLO4','Design solutions to practical problems using the knowledge acquired in the course (PBL)','C5',NULL,'2026-11-07 01:24:08'),(84,30,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(85,30,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(86,30,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(87,30,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(88,31,'CLO1','Explain the basic network components and data representation in networks to state its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(89,31,'CLO2','Make use of Data Link layer services, devices, techniques, and protocols within a network to solve related problems.','C3',NULL,'2026-11-07 01:24:08'),(90,31,'CLO3','Identify features, services, and protocols of Network and Transmission layers by applying acquired knowledge.','C3',NULL,'2026-11-07 01:24:08'),(91,32,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(92,32,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(93,32,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(94,32,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(95,33,'CLO1','Explain the meanings of selected Qur\'anic vocabulary, basic Arabic grammar, and sentence structures studied in the course to develop foundational understanding of Qur\'anic Arabic.','C2',NULL,'2026-11-07 01:24:08'),(96,33,'CLO2','Apply Arabic grammar rules, verb forms, pronouns, particles, and sentence patterns to translate and interpret Qur\'anic verses covered in the course.','C3',NULL,'2026-11-07 01:24:08'),(97,33,'CLO3','Analyze Qur\'anic verses by integrating vocabulary, grammar, and translation skills to derive accurate meanings and demonstrate comprehension of the selected Surahs.','C4',NULL,'2026-11-07 01:24:08'),(98,34,'CLO1','Explain fundamental database concepts, core principles and significance to state its main idea','C2',NULL,'2026-11-07 01:24:08'),(99,34,'CLO2','Construct logical conceptual and physical data schema using data models to organize and structure data , ensure data integrity and facilitate effective data management','C3',NULL,'2026-11-07 01:24:08'),(100,34,'CLO3','Make use of relational and logical database design concepts to identify anamolies in database by performing normalization techniques','C3',NULL,'2026-11-07 01:24:08'),(101,35,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(102,35,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(103,35,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(104,35,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(105,36,'CLO1','Explain the characteristics and services of different structures of operating systems to state its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(106,36,'CLO2','Demonstrate basic structures, functions, and algorithms of OS to perform comparative analysis of algorithms.','C2',NULL,'2026-11-07 01:24:08'),(107,36,'CLO3','Examine algorithms of system resource management to select appropriate algorithms for resource management.','C4',NULL,'2026-11-07 01:24:08'),(108,37,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(109,37,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(110,37,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(111,37,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(112,38,'CLO1','Demonstrate the understanding of the requirement engineering process to organize, compare, translate, and interpret the software requirements.','C2',NULL,'2026-11-07 01:24:08'),(113,38,'CLO2','Apply the acquired requirements engineering knowledge using templates and modelling techniques to document requirements.','C3',NULL,'2026-11-07 01:24:08'),(114,38,'CLO3','Illustrate the techniques and tools required for requirements validation, negotiations, prioritization, and management to organise the requirements engineering process.','C2',NULL,'2026-11-07 01:24:08'),(115,39,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(116,39,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(117,39,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(118,39,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(119,40,'CLO1','Demonstrate the basic theory of calculus of functions in several real variables to state its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(120,40,'CLO2','Apply the knowledge of differentiation to solve the practical problems.','C3',NULL,'2026-11-07 01:24:08'),(121,40,'CLO3','Make use of multiple integrals, line integrals, and surface integrals knowledge to solve real-world problems.','C3',NULL,'2026-11-07 01:24:08'),(122,41,'CLO1','Explain the meanings of selected Qur\'anic vocabulary, basic Arabic grammar, and sentence structures studied in the course to develop foundational understanding of Qur\'anic Arabic.','C2',NULL,'2026-11-07 01:24:08'),(123,41,'CLO2','Apply Arabic grammar rules, verb forms, pronouns, particles, and sentence patterns to translate and interpret Qur\'anic verses covered in the course.','C3',NULL,'2026-11-07 01:24:08'),(124,41,'CLO3','Analyze Qur\'anic verses by integrating vocabulary, grammar, and translation skills to derive accurate meanings and demonstrate comprehension of the selected Surahs.','C4',NULL,'2026-11-07 01:24:08'),(125,42,'CLO1','Define the core concepts of entrepreneurship and entrepreneurial processes to state their main idea.','C1',NULL,'2026-11-07 01:24:08'),(126,42,'CLO2','Explain the impact of a sustainable engineering solution in societal and environmental context.','C2',NULL,'2026-11-07 01:24:08'),(127,42,'CLO3','Apply concepts of entrepreneurship and entrepreneurial processes to design an appropriate business plan and select suitable business model.','C3',NULL,'2026-11-07 01:24:08'),(128,43,'CLO1','Define key civic and governance concepts to demonstrate understanding of rights and engagement in a democratic society.','C1',NULL,'2026-11-07 01:24:08'),(129,43,'CLO2','Explain civic institutions, community characteristics, and inclusive participation to highlight community engagement in social harmony.','C2',NULL,'2026-11-07 01:24:08'),(130,43,'CLO3','Apply civic concepts to real-world situations to promote equal rights, address social issues, and engage with the community.','C3',NULL,'2026-11-07 01:24:08'),(131,44,'CLO1','Explain core concepts of system and network administration, including foundational principles, workstations, servers, operating systems, and lifecycle management.','C2',NULL,'2026-11-07 01:24:08'),(132,44,'CLO2','Apply service deployment, virtualization, cloud and on-premise infrastructure, networking, disaster recovery and risk management concepts to ensure reliable, scalable, and secure operations.','C3',NULL,'2026-11-07 01:24:08'),(133,44,'CLO3','Explain administration of enterprise services, including email, storage, backup, web services, operational best practices, and professional pathways and certifications in system and network administration.','C2',NULL,'2026-11-07 01:24:08'),(134,45,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(135,45,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(136,45,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(137,45,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(138,46,'CLO1','Understand the fundamental principles and operations of database systems, to work effectively with data storage, retrieval, and manipulation.','C2',NULL,'2026-11-07 01:24:08'),(139,46,'CLO2','Apply relational database concepts to design and implement database schemas, stored procedures, and views for effective data management and retrieval','C3',NULL,'2026-11-07 01:24:08'),(140,46,'CLO3','Analyze complex database scenarios to develop and evaluate advanced strategies for optimal database performance and integrity','C4',NULL,'2026-11-07 01:24:08'),(141,47,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(142,47,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(143,47,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(144,47,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(145,48,'CLO1','Explain the \'best,\' \'average,\' and \'worst\' case behavior of an algorithm to design and analyze its efficiency.','C2',NULL,'2026-11-07 01:24:08'),(146,48,'CLO2','Apply informal and formal methods to analyze time and space complexity of data structures and algorithms.','C3',NULL,'2026-11-07 01:24:08'),(147,48,'CLO3','Apply problem-solving strategies to address real-world problems effectively.','C3',NULL,'2026-11-07 01:24:08'),(148,49,'CLO1','Explain security components, protocols and standards to achieve security services.','C2',NULL,'2026-11-07 01:24:08'),(149,49,'CLO2','Identify appropriate techniques to tackle and solve problems in the discipline of information security.','C3',NULL,'2026-11-07 01:24:08'),(150,49,'CLO3','Apply various security and risk management tools for achieving information security and privacy.','C3',NULL,'2026-11-07 01:24:08'),(151,50,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(152,50,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(153,50,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(154,50,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(155,51,'CLO1','Outline the basic concepts of digital marketing','C2',NULL,'2026-11-07 01:24:08'),(156,51,'CLO2','Choose the appropriate type of digital marketing for promoting business','C3',NULL,'2026-11-07 01:24:08'),(157,51,'CLO3','Analyze digital marketing data for business insights','C4',NULL,'2026-11-07 01:24:08'),(158,52,'CLO1','Define the fundamental concepts of prevalent enterprise systems in information technology to show their functionalities and applications within organizational contexts.','C1',NULL,'2026-11-07 01:24:08'),(159,52,'CLO2','Explain the challenges linked with the implementation of IT enterprise systems and their consequential impacts on organizational operations and strategies to outline the complexities inherent in adopting such systems.','C2',NULL,'2026-11-07 01:24:08'),(160,52,'CLO3','Develop a leading Enterprise System package (Oracle/SAP) to build business operations and decision making mechanisms.','C3',NULL,'2026-11-07 01:24:08'),(161,53,'CLO1','Explain basic concepts, purpose and structural contents of report and proposal in the context of Professional and Academic Communication.','C2',NULL,'2026-11-07 01:24:08'),(162,53,'CLO2','Apply different techniques and principles to prepare a report, business proposals, letters or paraphrase the given passage','C3',NULL,'2026-11-07 01:24:08'),(163,53,'CLO3','Explain key concepts, structure and commonly used term related to FYP in the context of academic and research and project documentation.','C2',NULL,'2026-11-07 01:24:08'),(164,53,'CLO4','Participate in presentations and volunteer to share your knowledge in the class.','A2',NULL,'2026-11-07 01:24:08'),(165,54,'CLO1','Demonstrate the fundamental concepts of IT infrastructure by stating its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(166,54,'CLO2','Identify the appropriate building blocks for IT infrastructure by applying its various techniques.','C3',NULL,'2026-11-07 01:24:08'),(167,54,'CLO3','Explain the major aspects of IT infrastructure deployment by comparing its major strategies.','C2',NULL,'2026-11-07 01:24:08'),(168,55,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(169,55,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(170,55,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(171,55,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(172,56,'CLO1','Explain fundamental concepts of Artificial Intelligence to interpret its main ideas.','C2',NULL,'2026-11-07 01:24:08'),(173,56,'CLO2','Apply artificial intelligence techniques to solve real-world problems.','C3',NULL,'2026-11-07 01:24:08'),(174,56,'CLO3','Analyze artificial intelligence techniques to apply them efficiently in various situations.','C4',NULL,'2026-11-07 01:24:08'),(175,57,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(176,57,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(177,57,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(178,57,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(179,58,'CLO1','Understand fundamental concepts of Web engineering to comprehend the essential principles foundational to web development and design.','C2',NULL,'2026-11-07 01:24:08'),(180,58,'CLO2','Develop front end web applications using Html, CSS and JavaScript to structure content, incorporate styling, and integrate interactivity into web pages.','C3',NULL,'2026-11-07 01:24:08'),(181,58,'CLO3','Apply server side programming languages and integrate database functionality for generating dynamic web applications.','C3',NULL,'2026-11-07 01:24:08'),(182,59,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(183,59,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(184,59,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(185,59,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(186,60,'CLO1','Explain fundamental concepts of probability and statistics along with graphical representation to state their main ideas.','C2',NULL,'2026-11-07 01:24:08'),(187,60,'CLO2','Apply probability formulas and distributions to solve real-world problems.','C3',NULL,'2026-11-07 01:24:08'),(188,60,'CLO3','Apply basic statistical techniques to engineering data for solving various problems.','C3',NULL,'2026-11-07 01:24:08'),(189,61,'CLO1','Understand the key concepts of Android application development for generating creative and efficient mobile applications.','C2',NULL,'2026-11-07 01:24:08'),(190,61,'CLO2','Construct mobile applications layout to optimize user interaction.','C3',NULL,'2026-11-07 01:24:08'),(191,61,'CLO3','Create mobile applications for comprehensive systems using latest trends and practices to address complex user needs.','C3',NULL,'2026-11-07 01:24:08'),(192,62,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(193,62,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(194,62,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(195,62,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(196,63,'CLO1','Explain fundamental concepts of project management knowledge areas and process groups to state their main idea.','C2',NULL,'2026-11-07 01:24:08'),(197,63,'CLO2','Demonstrate the ability to compare software project management process areas and knowledge areas','C2',NULL,'2026-11-07 01:24:08'),(198,63,'CLO3','Apply acquired knowledge of software project management knowledge areas and process groups to develop various software project management plans on small scale project.','C3',NULL,'2026-11-07 01:24:08'),(199,64,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(200,64,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(201,64,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(202,64,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(203,65,'CLO1','Demonstrate a deep understanding of computing principles, pedagogical theories, and instructional design methods for addressing problems related to computing domain','C2',NULL,'2026-11-07 01:24:08'),(204,65,'CLO2','Demonstrate the ability to apply knowledge of computing, mathematics, and related fields in solving real-world computing problems to propose the FYP- idea by identifying all its aspects and challenges','C2',NULL,'2026-11-07 01:24:08'),(205,65,'CLO3','Analyze the research literature to write project proposal and work breakdown structure according to the scientific writing standards.','C4',NULL,'2026-11-07 01:24:08'),(206,65,'CLO4','Follow the instructions of the supervisor to devise a design or method and expected solution to get the results','P3',NULL,'2026-11-07 01:24:08'),(207,65,'CLO5','Present technical information through written reports, oral presentations, and visual aids (e.g., diagrams, software interfaces) to communicate complex technical content to a non-technical audience','A2',NULL,'2026-11-07 01:24:08'),(208,65,'CLO6','Demonstrate the societal worth of the proposed solution to show how their project directly addresses a specific societal issue','A3',NULL,'2026-11-07 01:24:08'),(209,65,'CLO7','Display a professional commitment to ethical practice on a daily basis to share ideas and updates with in a team setting','A5',NULL,'2026-11-07 01:24:08'),(210,65,'CLO8','Recognize the importance of being answerable for the progress and quality of their contributions to the project','A5',NULL,'2026-11-07 01:24:08'),(211,66,'CLO1','Learn about the different parallel architecture, profiling and parallelization of code','C2',NULL,'2026-11-07 01:24:08'),(212,66,'CLO2','Analytical modeling and performance of parallel programs','C4',NULL,'2026-11-07 01:24:08'),(213,66,'CLO3','Analyze complex problems with shared memory programming with OpenMP','C3',NULL,'2026-11-07 01:24:08'),(214,67,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(215,67,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(216,67,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(217,67,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(218,68,'CLO1','Explain the major components of a computer, basics of computer organization and the interconnection between computer modules.','C1',NULL,'2026-11-07 01:24:08'),(219,68,'CLO2','Demonstrate the functions and internal working of Central Processing unit and Assembly Language.','C2',NULL,'2026-11-07 01:24:08'),(220,68,'CLO3','Analyze the memory hierarchy, I/O modules, instruction set architecture (x86- 64), addressing modes, formats and Assembly language techniques.','C4',NULL,'2026-11-07 01:24:08'),(221,69,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(222,69,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(223,69,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(224,69,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:08'),(225,70,'CLO1','Demonstrate cloning, and snapshotting of virtual environments using VMware, to configure and manage virtual machines by stating facts and figures.','C2',NULL,'2026-11-07 01:24:08'),(226,70,'CLO2','Apply complex issues related to resource allocation and optimization in virtual environments by examining facts and techniques.','C3',NULL,'2026-11-07 01:24:08'),(227,70,'CLO3','Utilize virtualization techniques to deploy, manage, and protect applications within a virtual environment by applying acquired knowledge.','C3',NULL,'2026-11-07 01:24:08'),(228,71,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:08'),(229,71,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:08'),(230,71,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:09'),(231,71,'CLO4','Contribute actively and responsibly individually or in teams during laboratory activities, demonstrating a positive attitude and willingness to participate.','A2',NULL,'2026-11-07 01:24:09'),(232,72,'CLO1','Explain the fundamental concepts of IoT, highlighting its core principles, applications, and the interconnectedness of devices and systems','C2',NULL,'2026-11-07 01:24:09'),(233,72,'CLO2','Demonstrate the ability to design and implement IoT systems by applying key concepts and methodologies learned in the course','C3',NULL,'2026-11-07 01:24:09'),(234,72,'CLO3','Develop a comprehensive understanding of key concepts of IoT to real-world scenarios, focusing on the integration and','C3',NULL,'2026-11-07 01:24:09'),(235,73,'CLO1','Apply the computing knowledge to use appropriate techniques, resources, and modern engineering tools with an understanding of their limitations to complete FYP','P4',NULL,'2026-11-07 01:24:09'),(236,73,'CLO2','Construct and document the architecture and design of the project to integrate various system components, technologies, and to ensure alignment with both functional and non-functional requirements','P5',NULL,'2026-11-07 01:24:09'),(237,73,'CLO3','Write functional code of the project to create working modules of the project','P5',NULL,'2026-11-07 01:24:09'),(238,73,'CLO4','Evaluate the quality and significance of the results, comparing them to initial goals, literature benchmarks, or expectations, and deciding whether the project outcomes are successful or require improvement','C5',NULL,'2026-11-07 01:24:09'),(239,73,'CLO5','Formulate a formal final report and present the project in professional and effective way','A4',NULL,'2026-11-07 01:24:09'),(240,73,'CLO6','Organize and integrate different viewpoints during the defense, presenting a balanced perspective','A4',NULL,'2026-11-07 01:24:09'),(241,73,'CLO7','Consistently apply ethical principles across the project lifecycle, from ideation to deployment, ensuring transparency in reporting project limitations and potential biases','A5',NULL,'2026-11-07 01:24:09'),(242,73,'CLO8','Explain how the individual and collaborative work of students contributed to the overall project goals and how their contributions fit into the larger system','C2',NULL,'2026-11-07 01:24:09'),(243,73,'CLO9','Evaluate the outcomes of the project, assessing the effectiveness of different approaches and making recommendations for improvement based on evidence','C5',NULL,'2026-11-07 01:24:09'),(244,74,'CLO1','Explain the foundational concepts and principles of cybersecurity to enable students to recognize and respond to evolving cyber threats effectively.','C2',NULL,'2026-11-07 01:24:09'),(245,74,'CLO2','Demonstrate the effectiveness of cybersecurity risk management to make informed decisions and mitigate cyber risks in diverse organizational contexts.','C2',NULL,'2026-11-07 01:24:09'),(246,74,'CLO3','Develop a comprehensive understanding of key cybersecurity technologies and best practices enabling individuals to assess and implement robust security measures effectively, safeguarding digital assets and systems.','C3',NULL,'2026-11-07 01:24:09'),(247,75,'CLO1','Demonstrate the task by interpreting, summarizing, and explaining key concepts/ principles / relationships within the domain, enabling them to apply acquired knowledge effectively in diverse contexts.','C2',NULL,'2026-11-07 01:24:09'),(248,75,'CLO2','Practice theoretical concepts for conducting the experiments / projects of varying complexities to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:09'),(249,75,'CLO3','Practice underlying theoretical concepts through modern tool usage to achieve desired outcomes.','P3',NULL,'2026-11-07 01:24:09'),(250,75,'CLO4','Contribute actively and responsibly individually or in teams during laboratory','A2',NULL,'2026-11-07 01:24:09'),(251,76,'CLO1','Demonstrate proficiency in using version control systems for collaborative software development','C2',NULL,'2026-11-07 01:24:09'),(252,76,'CLO2','Apply infrastructure as code principles to automate infrastructure provisioning and management','C3',NULL,'2026-11-07 01:24:09'),(253,76,'CLO3','Identify best practices for monitoring, logging, and performance optimization','C3',NULL,'2026-11-07 01:24:09'),(254,77,'CLO1','Understand familiar, everyday expressions and very simple sentences, which relate to the satisfying of concrete needs','C2',NULL,'2026-11-07 01:24:09'),(255,77,'CLO2','Utilize words of everyday use to introduce him/herself and others as well as ask others about themselves.','C3',NULL,'2026-11-07 01:24:09'),(256,77,'CLO3','Apply different sentences to communicate about where they live, who they know and what they own, and what they need etc.','C3',NULL,'2026-11-07 01:24:09');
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `course_assignments`
--

LOCK TABLES `course_assignments` WRITE;
/*!40000 ALTER TABLE `course_assignments` DISABLE KEYS */;
INSERT INTO `course_assignments` VALUES (1,2,2,2,'2026-11-25 04:54:47'),(2,3,2,2,'2026-11-25 04:54:47');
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
) ENGINE=InnoDB AUTO_INCREMENT=78 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `courses`
--

LOCK TABLES `courses` WRITE;
/*!40000 ALTER TABLE `courses` DISABLE KEYS */;
INSERT INTO `courses` VALUES (1,1,'ITC101','Introduction to Information Technology',3,'2026-11-05 17:42:31'),(2,1,'ITC201','Database Systems',3,'2026-11-05 17:42:31'),(3,1,'ITC301','Web Engineering',3,'2026-11-05 17:42:31'),(4,1,'ITC401','Information Security',3,'2026-11-05 17:42:31'),(5,1,'ITC499','Final Year Project',3,'2026-11-05 17:42:31'),(6,1,'ITPF-126','Programming Fundamentals',3,'2026-11-07 01:24:08'),(7,1,'ITPF-126-L','Programming Fundamentals (Lab)',1,'2026-11-07 01:24:08'),(8,1,'CSIT-101','Application of Information & Communication Technology',2,'2026-11-07 01:24:08'),(9,1,'CSIT-101-L','Application of Information & Communication Technology (Lab)',1,'2026-11-07 01:24:08'),(10,1,'SSIS-102','Islamic Studies',2,'2026-11-07 01:24:08'),(11,1,'NSAP-103','Applied Physics',2,'2026-11-07 01:24:08'),(12,1,'NSAP-103-L','Applied Physics (Lab)',1,'2026-11-07 01:24:08'),(13,1,'ESFE-104','Functional English',3,'2026-11-07 01:24:08'),(14,1,'SSPS-105','Pakistan Studies',2,'2026-11-07 01:24:08'),(15,1,'ITPM-116','Math 1',3,'2026-11-07 01:24:08'),(16,1,'ESEW-108','Expository Writing',3,'2026-11-07 01:24:08'),(17,1,'ITOO-127','Object Oriented Programming',3,'2026-11-07 01:24:08'),(18,1,'ITOO-127-L','Object Oriented Programming (Lab)',1,'2026-11-07 01:24:08'),(19,1,'QRDS-106','Discrete Structures',3,'2026-11-07 01:24:08'),(20,1,'ITSE-128','Software Engineering',3,'2026-11-07 01:24:08'),(21,1,'QRCA-107','Calculus & Analytical Geometry',1,'2026-11-07 01:24:08'),(22,1,'SSIC-109','Ideology and Constitution of Pakistan',2,'2026-11-07 01:24:08'),(23,1,'ITPM-117','Math 2',3,'2026-11-07 01:24:08'),(24,1,'ITDA-229','Data Structures',3,'2026-11-07 01:24:08'),(25,1,'ITDA-229-L','Data Structures (Lab)',1,'2026-11-07 01:24:08'),(26,1,'ITLA-218','Linear Algebra',1,'2026-11-07 01:24:08'),(27,1,'SSIP-211','Introduction To Psychology',2,'2026-11-07 01:24:08'),(28,1,'AHPP-210','Professional Practices',2,'2026-11-07 01:24:08'),(29,1,'ITDL-230','Digtal Logic Design',2,'2026-11-07 01:24:08'),(30,1,'ITDL-230-L','Digtal Logic Design (Lab)',1,'2026-11-07 01:24:08'),(31,1,'ITCN-231','Computer Networks',2,'2026-11-07 01:24:08'),(32,1,'ITCN-231-L','Computer Networks (Lab)',1,'2026-11-07 01:24:08'),(33,1,'ITCN-212','Understanding of Holy Quran-I',1,'2026-11-07 01:24:08'),(34,1,'ITDB-232','Database Systems',3,'2026-11-07 01:24:08'),(35,1,'ITDB-232-L','Database Systems (Lab)',1,'2026-11-07 01:24:08'),(36,1,'ITOS-233','Operating Systems',2,'2026-11-07 01:24:08'),(37,1,'ITOS-233-L','Operating Systems (Lab)',1,'2026-11-07 01:24:08'),(38,1,'ITSR-278','Software Requirement Engineering',2,'2026-11-07 01:24:08'),(39,1,'ITSR-278-L','Software Requirement Engineering (Lab)',1,'2026-11-07 01:24:08'),(40,1,'ITMV-219','Multivariable Calculus',3,'2026-11-07 01:24:08'),(41,1,'ITCN-213','Understanding of Holy Quran-Ii',1,'2026-11-07 01:24:08'),(42,1,'MSEP-214','Entrepreneurship',2,'2026-11-07 01:24:08'),(43,1,'SSCE-215','Civics and Community Engagement',1,'2026-11-07 01:24:08'),(44,1,'ITSN-334','System & Network Administration',2,'2026-11-07 01:24:08'),(45,1,'ITSN-334-L','System & Network Administration (Lab)',1,'2026-11-07 01:24:08'),(46,1,'ITDM-335','Database Administration & Management',2,'2026-11-07 01:24:08'),(47,1,'ITDM-335-L','Database Administration & Management (Lab)',1,'2026-11-07 01:24:08'),(48,1,'ITAA-336','Analysis of Algorithm',1,'2026-11-07 01:24:08'),(49,1,'ITIS-337','Information Security',2,'2026-11-07 01:24:08'),(50,1,'ITIS-337-L','Information Security (Lab)',1,'2026-11-07 01:24:08'),(51,1,'ITDK-379','Digital Marketing',3,'2026-11-07 01:24:08'),(52,1,'ITES-380','Enterprise Systems',3,'2026-11-07 01:24:08'),(53,1,'ITTB-320','Technical & Business Writing',3,'2026-11-07 01:24:08'),(54,1,'ITII-338','It Infrastructure',2,'2026-11-07 01:24:08'),(55,1,'ITII-338-L','It Infrastructure (Lab)',1,'2026-11-07 01:24:08'),(56,1,'ITAI-339','Artificial Intelligence',2,'2026-11-07 01:24:08'),(57,1,'ITAI-339-L','Artificial Intelligence (Lab)',1,'2026-11-07 01:24:08'),(58,1,'ITWT-340','Web Technologies',2,'2026-11-07 01:24:08'),(59,1,'ITWT-341-L','Web Technologies (Lab)',1,'2026-11-07 01:24:08'),(60,1,'ITPS-321','Probability & Statistics',1,'2026-11-07 01:24:08'),(61,1,'ITMA-381','Mobile Application Development',2,'2026-11-07 01:24:08'),(62,1,'ITMA-381-L','Mobile Application Development (Lab)',1,'2026-11-07 01:24:08'),(63,1,'ITPM-482','Software Project Management',2,'2026-11-07 01:24:08'),(64,1,'ITPM-482-L','Software Project Management (Lab)',1,'2026-11-07 01:24:08'),(65,1,'ITFP-498','Final Year Project',6,'2026-11-07 01:24:08'),(66,1,'ITPC-441','Parallel & Distributed Computing',2,'2026-11-07 01:24:08'),(67,1,'ITPC-441-L','Parallel & Distributed Computing (Lab)',1,'2026-11-07 01:24:08'),(68,1,'ITCO-442','Computer Organization & Assembly Language',1,'2026-11-07 01:24:08'),(69,1,'ITCO-442-L','Computer Organization & Assembly Language (Lab)',1,'2026-11-07 01:24:08'),(70,1,'ITVS-483','Virtual System and Services',2,'2026-11-07 01:24:08'),(71,1,'ITVS-483-L','Virtual System and Services (Lab)',1,'2026-11-07 01:24:08'),(72,1,'ITIO-484','Internet of Things',3,'2026-11-07 01:24:09'),(73,1,'ITFP-499','Final Year Project',6,'2026-11-07 01:24:09'),(74,1,'ITCS-443','Cyber Security',2,'2026-11-07 01:24:09'),(75,1,'ITCS-443-L','Cyber Security (Lab)',1,'2026-11-07 01:24:09'),(76,1,'ITDO-485','Fundamentals of Devops',3,'2026-11-07 01:24:09'),(77,1,'ITFL-477','Foreign Language',3,'2026-11-07 01:24:09');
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enrollments`
--

LOCK TABLES `enrollments` WRITE;
/*!40000 ALTER TABLE `enrollments` DISABLE KEYS */;
INSERT INTO `enrollments` VALUES (1,5,3,2,'Enrolled','2026-11-08 23:00:41');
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exam_registrations`
--

LOCK TABLES `exam_registrations` WRITE;
/*!40000 ALTER TABLE `exam_registrations` DISABLE KEYS */;
INSERT INTO `exam_registrations` VALUES (1,5,1,'ITC301-1-001','50fd2c0a9de99b17f6af89b3c1ba8d3ba250a6cef658199b',NULL,'Cancelled','2026-11-08 23:00:41'),(2,5,2,'ITC301-2-001','2baf03e5d64a4919c65ba96d2c9bbb0701dbd17856cfa30f',NULL,'Registered','2026-11-11 05:10:00');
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `exam_schedules`
--

LOCK TABLES `exam_schedules` WRITE;
/*!40000 ALTER TABLE `exam_schedules` DISABLE KEYS */;
INSERT INTO `exam_schedules` VALUES (1,6,'2026-12-01','09:00:00','11:00:00','Room 101',1,4,'2026-11-08 23:00:41'),(2,5,'2026-11-11','00:00:00','23:59:00','Room 102',2,4,'2026-11-11 05:10:00');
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
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `faculty_exam_papers`
--

LOCK TABLES `faculty_exam_papers` WRITE;
/*!40000 ALTER TABLE `faculty_exam_papers` DISABLE KEYS */;
INSERT INTO `faculty_exam_papers` VALUES (1,2,2,2,'ITC201','Database Systems','Mid',25,'D:\\FYP\\backend\\uploads\\1793947091772-278070107.pdf',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending','2026-11-06 06:38:11',NULL),(2,2,3,2,'ITC301','Web Engineering','Final',50,'D:\\FYP\\backend\\uploads\\1793956227429-806415363.pdf',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending','2026-11-06 09:10:27',NULL),(3,2,3,2,'ITC301','Web Engineering','Final',50,'D:\\FYP\\backend\\uploads\\1793956241317-885305437.pdf',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Pending','2026-11-06 09:10:41',NULL),(4,2,3,2,'ITC301','Web Engineering','Final',50,'D:\\FYP\\backend\\uploads\\1794013868849-525872731.pdf',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Approved','2026-11-07 01:11:08',NULL),(5,2,3,2,'ITC301','Web Engineering','Final',50,'D:\\FYP\\backend\\uploads\\1794036307187-754073184.pdf',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'Approved','2026-11-07 07:25:07',NULL),(6,2,3,2,'ITC301','Web Engineering','Final',50,'D:\\FYP\\backend\\uploads\\1794096100035-479544242.pdf',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Ddsb+WGyXSGK8wjOsotvBa1FfVB0Q6uUQVWISgBHa/snGlsVOK0/cFTe7loYnUBJQ/mSqgrdpW+CKuA9ERUtLA2iC6ukfUNOl3oz/QAP9ZzAPNFobIURFcN7bAajBhGbnE+0M+5qVkvmXFdiGg87wIIng7QOaTrTiiLBZjUT/VsV+PhQf5yxB/rXxuDpP5B+YxI0oqPop920yVRBZATn44pVV/gOl/4epigfumu3ynpuP3pH7QsSChvcLK3qabmnXSCETNup8e99OZRvNfhQadV/xhAhsocOqEUo6rAYDNNZ/1x9+r6uyyfIC6eu2yBk28llISsao4QHCWQqrHn+kw==','YSBzHyxzN/XimQdhw3zvBssu1RW4KNCSArZwgjydi0SOECsvR1ptNfWuGYaKYph27ydQKhnyCAaHGIM3xEFViTIBTvrg26j4DedgihzyaZchrKb1Aom+cqi3OoIqBCRs9wITtfJpjq7R3MAyrXdE3FDU6c0BxMHaOq2NomOX1x7daB2dz82DIN4AY+c9eNI8po3th49FLjKZu1iLh+tMPflg3DOvWBAXkxKMU7YsIL6L1wnjlbLkh100GjGxYLhIU8tQlJevEZ3epd2SZOXBamNb24oEHUU9dV42BYcuO6/MLXEHP0EHgbDMolP+Oh8yFnhibi9ESqSt2jQhdo+oDw==',3,'580fec4dd9369ee1c7a6d94c',1,'Approved','2026-11-08 00:01:40','2026-11-08 00:03:15');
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `invigilator_assignments`
--

LOCK TABLES `invigilator_assignments` WRITE;
/*!40000 ALTER TABLE `invigilator_assignments` DISABLE KEYS */;
INSERT INTO `invigilator_assignments` VALUES (1,1,7,4,'2026-11-08 23:00:41'),(2,2,7,4,'2026-11-11 05:10:00');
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
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,2,'Paper rejected by automatic check (ITC310)','1. Course code ITC310 does not match the selected course (ITC301)\n2. Q1: question is too short or vague\n3. Q1: no CLO is mapped\n4. Q3: duplicate question\n5. Q4: CLO4 does not belong to this course\n6. Q6: question numbering should be Q5\n7. Question marks add up to 60, but total marks is 50\n8. CLO3 is not assessed by any question\n9. Exam duration (duration_min) is missing','InApp',0,'2026-11-07 01:09:27'),(2,2,'Paper rejected by automatic check (ITC301)','1. Questions list is required','InApp',0,'2026-11-07 07:12:17'),(3,2,'Paper rejected by automatic check (ITC301)','1. Q1: question is too short or vague\n2. Q3: duplicate question\n3. Q5: question numbering should be Q4\n4. Q5: CLO5 does not belong to this course\n5. Q5: no CLO is mapped\n6. Question marks add up to 47, but total marks is 50\n7. CLO3 is not assessed by any question\n8. Exam duration (duration_min) is missing','InApp',0,'2026-11-07 07:25:29'),(4,5,'Exam schedule','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-08 23:00:41'),(5,7,'Invigilation duty','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-08 23:00:41'),(6,5,'Exam schedule','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-11 05:10:01'),(7,7,'Invigilation duty','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-11 05:10:01'),(8,5,'Exam schedule','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-13 13:56:08'),(9,7,'Invigilation duty','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-13 13:56:08'),(10,5,'Exam schedule','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-13 14:01:14'),(11,7,'Invigilation duty','Web Engineering (ITC301) Final exam on 2026-12-01, 09:00:00 to 11:00:00, room Room 101.','InApp',0,'2026-11-13 14:01:14');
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
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paper_question_clos`
--

LOCK TABLES `paper_question_clos` WRITE;
/*!40000 ALTER TABLE `paper_question_clos` DISABLE KEYS */;
INSERT INTO `paper_question_clos` VALUES (1,1,1),(2,2,1),(3,3,2),(4,4,2),(5,5,3),(6,6,1),(7,7,1),(8,8,2),(9,9,2),(10,10,3),(11,11,1),(12,12,1),(13,13,2),(14,14,2),(15,15,3);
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
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paper_questions`
--

LOCK TABLES `paper_questions` WRITE;
/*!40000 ALTER TABLE `paper_questions` DISABLE KEYS */;
INSERT INTO `paper_questions` VALUES (1,4,1,'Explain the client-server architecture of the web and describe the role of HTTP, a browser and a web server.',10,'C2'),(2,4,2,'Differentiate between static and dynamic web applications. Give two examples of each.',10,'C2'),(3,4,3,'Design a login page for a student portal using HTML and CSS with email and password fields.',10,'C3'),(4,4,4,'Develop a Node.js and Express route that checks a user in a database and returns a JSON response.',10,'C3'),(5,4,5,'Evaluate two techniques for securing a web application and apply one of them to the login route from Q4.',10,'C4'),(6,5,1,'Explain the client-server architecture and the role of HTTP in web applications.',8,'C2'),(7,5,2,'Describe the difference between static and dynamic web pages with suitable examples.',8,'C2'),(8,5,3,'Design an HTML and CSS registration form with client-side validation using JavaScript.',12,'C6'),(9,5,4,'Develop a responsive web page layout using CSS flexbox or grid for a product catalogue.',10,'C6'),(10,5,5,'Apply server-side scripting to connect a web form to a database and evaluate the security risks of the solution.',12,'C3'),(11,6,1,'Explain the client-server architecture and the role of HTTP in web applications.',8,'C2'),(12,6,2,'Describe the difference between static and dynamic web pages with suitable examples.',8,'C2'),(13,6,3,'Design an HTML and CSS registration form with client-side validation using JavaScript.',12,'C6'),(14,6,4,'Develop a responsive web page layout using CSS flexbox or grid for a product catalogue.',10,'C6'),(15,6,5,'Apply server-side scripting to connect a web form to a database and evaluate the security risks of the solution.',12,'C3');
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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paper_review_history`
--

LOCK TABLES `paper_review_history` WRITE;
/*!40000 ALTER TABLE `paper_review_history` DISABLE KEYS */;
INSERT INTO `paper_review_history` VALUES (1,4,3,'Approved','CLO/PLO alignment verified',NULL,'2026-11-07 01:14:20'),(2,5,3,'Approved','CLO and PLO coverage is complete. Approved.',NULL,'2026-11-07 07:37:01'),(3,6,3,'Approved','Approved.','YSBzHyxzN/XimQdhw3zvBssu1RW4KNCSArZwgjydi0SOECsvR1ptNfWuGYaKYph27ydQKhnyCAaHGIM3xEFViTIBTvrg26j4DedgihzyaZchrKb1Aom+cqi3OoIqBCRs9wITtfJpjq7R3MAyrXdE3FDU6c0BxMHaOq2NomOX1x7daB2dz82DIN4AY+c9eNI8po3th49FLjKZu1iLh+tMPflg3DOvWBAXkxKMU7YsIL6L1wnjlbLkh100GjGxYLhIU8tQlJevEZ3epd2SZOXBamNb24oEHUU9dV42BYcuO6/MLXEHP0EHgbDMolP+Oh8yFnhibi9ESqSt2jQhdo+oDw==','2026-11-08 00:03:15');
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
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `plos`
--

LOCK TABLES `plos` WRITE;
/*!40000 ALTER TABLE `plos` DISABLE KEYS */;
INSERT INTO `plos` VALUES (1,1,'PLO1','Academic Education: To prepare graduates as computing professionals','2026-11-05 17:42:31'),(2,1,'PLO2','Knowledge for Solving Computing Problems: Apply knowledge of computing fundamentals, knowledge of a computing specialization, and mathematics, science, and domain knowledge appropriate for the computing specialization to the abstraction and conceptualization of computing models from defined problems and requirements','2026-11-05 17:42:31'),(3,1,'PLO3','Problem Analysis: Identify, formulate, research literature, and solve complex computing problems reaching substantiated conclusions using fundamental principles of mathematics, computing sciences, and relevant domain disciplines','2026-11-05 17:42:31'),(4,1,'PLO4','Design/Development of Solutions: Design and evaluate solutions for complex computing problems, and design and evaluate systems, components, or processes that meet specified needs with appropriate consideration for public health and safety, cultural, societal, and environmental considerations','2026-11-07 01:24:08'),(5,1,'PLO5','Modern Tool Usage: Create, select, adapt and apply appropriate techniques, resources, and modern computing tools to complex computing activities, with an understanding of the limitations','2026-11-07 01:24:08'),(6,1,'PLO6','Individual and Teamwork: Function effectively as an individual and as a member or leader in diverse teams and in multi-disciplinary settings','2026-11-07 01:24:08'),(7,1,'PLO7','Communication: Communicate effectively with the computing community and with society at large about complex computing activities by being able to comprehend and write effective reports, design documentation, make effective presentations, and give and understand clear instructions','2026-11-07 01:24:08'),(8,1,'PLO8','Computing Professionalism and Society: Understand and assess societal, health, safety, legal, and cultural issues within local and global contexts, and the consequential responsibilities relevant to professional computing practice','2026-11-07 01:24:08'),(9,1,'PLO9','Ethics: Understand and commit to professional ethics, responsibilities, and norms of professional computing practice','2026-11-07 01:24:08'),(10,1,'PLO10','Life-long Learning: Recognize the need, and have the ability, to engage in independent learning for continual development as a computing professional','2026-11-07 01:24:08');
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
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_fee_status`
--

LOCK TABLES `student_fee_status` WRITE;
/*!40000 ALTER TABLE `student_fee_status` DISABLE KEYS */;
INSERT INTO `student_fee_status` VALUES (1,5,2,'Paid','2026-11-13 14:01:14');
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
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_keys`
--

LOCK TABLES `user_keys` WRITE;
/*!40000 ALTER TABLE `user_keys` DISABLE KEYS */;
INSERT INTO `user_keys` VALUES (1,2,'-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA64y6TqlhB020T8TXbEXZ\n6QNQWfMnVMcMwUDWPeaWEej93xzCpZHEOKX6lwI02KZasHfVNoPPWR94yi3DHEhk\n37/zpbTpmW6j1Z3ynPtMZ8D9sXNTOV2mGEdn6BZKTJKK6YlqKu0F3BHOZw9RAc6T\nh14SYP9BGo7CvQ5zHGTox/TFYUYcmAKQGD3Wd8WuH/7nJRcb8BjiBkkQ5zTbO5GC\nEXEU8WjrTm15YF8bbG4QJF4UxJzNgssaca2G3QTuuzuxrv8np1u+ZS4W/4llD1o1\nDkkHhGYsnFl9NFPKYJ3L9aPhuUm6KhF96APsGraTyaDlbAILpe+pICvzmaj2H1rn\nwwIDAQAB\n-----END PUBLIC KEY-----\n','6+9yTEgGiJJuc+dnRbTW2063kUPrjQjocm3rRRYxMTGebp+yVvGaWeqQhRBrgEyD/DVCHhWLVO0+ULyBq9OQf7pPp1jSiKfbL8ObMpdusnyqSgwc38TFVi1nPvFzxEOtuw6MY2j0Itk9D8ap4hh+/sOgKrByUZqYy8d8w9MWOr5UD9AEqTaQLsN4Cn0MNNNwr0/sog8TztLhBiBoRzs8VlC7wVqe+AsiYnu1hUGIqrLa7/om/Bl2KMGS+fXS4eTWk5ef++QxMVp3Yh4OnQGtswcMujPBqWGSk/DL5ocn+UzpgOKBnwCQhv2vRt8WZIuhMYsuFh5Z7YMoPzqPwa87xrOpKL1RxXwe9G9FttxTMEe2jUW1g5nXxIlzKmb6C1w4tIIkvyyhKUwVkFgiTsjj2ocPnhkEnNotzVZiQyyLc3omsx4pOqLSEfqb27PBVwyU0ZODbSQFUklLpkB9weSL4Zgjr3kQVto6ou1V+CTqpyH+xn37LMi3aZpQyd/gz1CINwrSphhUUTgACdi5YA0E7Ud8ln575qcoWiEciMh8dx4FeJwuET04qH4BLQJMEvfu+FkYUKQuIzPAQpm4v9zi5jcVi+VBwhN3AG3YdC3mmBU0ySQwbpMZTdPvo1ICVzzpoXjRoSP1fUqwsQgDANIYq0h9nRMX5u+64ZH+sqtQqJ8uK2TBjcEhIRAKUBC05r6vlrNRnsM0wonCZBGml68GK5Hs89powwUgmcK/CSMYa0D+FqtoHS+eG/jIldMzlv+v5cPy1tuCFdhC/guyn8tvY2JIk8RP/yFCUnYdIWjX036Zgvv23O+cuhOeMj80wrYsxEF2Ds6vAWQyl7r2GXvkZJ9ritLc9FZNpkIeBFuwynetmNCU8FswERX4e9AMweKgbgtZ1NnoUygv8GbOlvR5M7t+SYyXOr20zQU4SIJ0Z2uT6DhSNORhlrOD5/hM8RYSfKWcysZTYxgK+dnr3x0bDVt0Ji1YZIdlJ6OPfF1MyK5iWUEXu3p/BvpDwkrFV5wIF9xRkcKoR1IALs9AmxiGHkHn5mj7rkKDVaG0Ucgjm6o+9wGwaYCDySL4yiTHCMrRIuEkpM80hmvcoW1vRH3qrly8UEXbqsOSVeCU2lrtjHWDBPZQOC/CZ29HxQfMGwIAOWBIX1XtnHWUJz+gaY/yBQft572BO7vrFE/3zhZR+Hq6O9ZFX0tcJXfApQvbthMY1Xhi0p2Axd+MJXhYKdsfSXqvbP8uHzIyeJZ6y3w1qLGYUXhfJo7zp1MxCLbxKEp+kS+PsXwA4SsPPqI3yj2a4/WsTrnpWgp9bkbgrC3GqfWis6Mpk20WRrYwF/XMgXAuoL00Utqh5xbmJQ5Zso3rxTwGywJUpS+8DvrrsxXWCc3ud6rwCG7TdR8GjrgZsMDyX7/IYnuVLMdc90lRvfRFeD7Lgr/Z2TEWdHBokWo5pRSXuHiTFoTNsmlTnicLNvxeyhc2A0PhYZIsp9McTZqmOpMv9t9mJLJCn/qnCj+fuW+rwNrty+48JbP0C2RJaqe/7OpxJJHrzqvkXnhnfpW/tsBBqBpLy8q/i+CP4Ecmn2JvzW0a/LmRluQkFPHgtTqiYt+rt7biHMXZ+yuj2TDeaHxJLDxyhTqCb2ubQWzDBTQwfqO4XrnEfCotB2OaJZU0eozTazG9Z0zv6GUCtYw4pvB5Aeq0RCpEMSQX5JSxBjjCvxjBp4lPT4ct7Vhc5//yr58ZrUJL1qj6OT81Mlb8npswCqicrWbxtjFIAZam9duvQTSVzJAu2a5eGbMPDW84+YRHxa5fyWMkorBuMN8AiiXOM8VvcZ/6FdWmU1VJSfzUNpSxnTdzUmsyR5MD+VqiC8oOiJfzzqMnHTTTpNkuij+fOKLEBd+fMgyM1DEtYtD4aiO1pEZuEdDAGVQu6CT8sjDDHilGSC8wS0iaHjGjrH4V8DvI5KrMChg+QQ2uqNl1xKKok1kKs+U0O6N2Ffi3v6OcJDTAftOp7NzXQYit5kjMdK1r/tVyKh7lPyu83fz5qsSXfKNgd8YTJ9QoR35XeLrS37U5y6yY5HCclpFylIIu5gF5ZGOWhtNTKbIWbMaVjUn6AwIsLKpSc4kiFvNue/Zmv7RJF+El/12ux5L8R6plV5HHL7NpnycZcE3IQDo+PVY6doN073HiM5Kq18H0MoMyIjjx0oFI7bKkUyWD5CYk6bhiD7GEbQCM3qo6TbibvhNjBfHTw3zDpqKOsPDDER0nb8o59ctg6oCEp4sYGesfnTySd499wcpAHYfi4L+qlIQkM/z80fJ9rfQsT98FaKstAA==','df3c29cc0c73106c3e4b82d078aecd9b429a8f187eb4a6e427e67ffe3caec787',1,'2026-11-08 00:01:40',NULL),(2,3,'-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAxCW8CL4xEupXYoUs72nJ\nrnnypOO6BMhC2gcXpjQJruVShzYbpgbKT5SPuJM2sKAAQ1p1wpJdhVjOJO5sgwZ1\ngUoqNrBT/qQRKZED6ewJfXne31qsUPOI2w1ls18hC8vczFDMIszuqLXYgm5SJZcD\nJLIrwYlb6RYfuIAAOMnWwG6bV32BBuAuk0S2eQyqQjSjtHm61PaR0GGFWGDfysls\n8oWVEx7/AdkpiqZFZxH7YWstLn01rAp31dAlz99BOEHF0fitvbz96opT5gMDE7tP\nZn8U7yRw6jS/2pa8Qyna6AmaubnMnnRnxNSvNtvsJia5P0q2cJorpfHbMu2xXGB9\n4QIDAQAB\n-----END PUBLIC KEY-----\n','jcmptgwajoY5M6idzlCHjuV2e36rNhwrmQ+B+zjrCfyAl7V/+EfbfCxAx6njco+HqCCF2oKeBdQM9IxK/w++k9gxNattBRWjbCGerzaZsscE+9Z7BIFkmalovJajj+kGR0YXhzDTh1itTdeD2UKxQNE7iqOEV7TtRnHfGbrSKvdEybhcRn766FGfjEhdsyfoLtrnWmznAB96I/hN2xIrrnjY2WcwPwzNDMkq6fG55wiMI/bmFDfLFfS1j87YtxGRFKA4S1OfvViEkgpW6XAbfRRYHRb9ENhbRo3j4//vm5BEf89y29RpZCfVT9VSotUOKlZCVWUvCZKJXOmkvyJcgjzdeR+TPRuEh1Eqoz0lYW6ZKgClcq2vhyqetDDXeGelJITeQ6GYPyI4TgWr5PZ7yYVJiBVpTKKM6LrwzaIESPfWVEHKBIfOKiBuBh3e02r4zlbI9IaozMnQG8dnoOdmwJWedkKA38wUZgovxgQWPlicbXbzsXbKHnvM5gXE/IpfqPt/6zSyumWV3xI+27DxwOBwztMo9SHdspWER+nBoCqSYQyZMK996+6/9L2UsOHFjqWkGo0dl8NkR3OTXIllMFPUu8GCPhkbSzHPafn4C2ec2O/NkpYwdTcd1PQqAb8MxeGaFXe5OvBvuKvTgwpfISfqVsCw9zxGm4kaWGY1iD7WOU91Z8dfJdgeK1KoXny51X1oBYHBIo8DXyf4x3YOgtg/PUIrzhm77nOvPkRYl4SSSBcDLEsjUzFJk82Pk6YjV91XluECf9ptATNUFY/c9l/SHc79LjPEPBY7ISNCW9q4A2wzeIwXo/DEUCAF6kbQ58mXfZsG3YuKPIIB8JyadSW5jaR1XkJup41mg0k18vzOwJXFU2peUNIgAs3Y1Af/BommcXD+uiyppIg8a7CNJHNUzGZesKHSLSYin4xfCyP1CN3XRx69iPpC2makejffZBCeikIwW+nGb2E6Mzp+IssG7OnFtVkS3nb4jftL+KKxzNAGh6o5kdmXPRPTG9moHafDIdgBzVO0BFwWjYHQNIsnwJYZCSYTy0yEoFyYcfFIrX7vGBdCnp222nHnhPPo8Jk8o+FfrrVyODIga5ZJVVD6PSI5+DNmoy2Ka7ex5Iw2yKTChr+CQZGQ/PgxBCrxwEICRvG6/xnb6mUITPbWRILWGRBexfRVN4Jre5ROXlCb70RE9GogjqHLb/BwUOrR/lCoffvDVwABLGkm1aXkBHe5D8oeTtyTSyRKXw4+IKFz1kelNxlHPmFvOqObcfCvzlcQDcfCk1dTRy6Db4pVPGhze9dL1Z/7oP7BzWEjlT240Io0m9ah/PALhvOsOPii0kVCCREezaCUrxnPRxAgwqJ/VqllMH2wAAFJJQajspyx+DpJo+xLd/djXrvU7oX9y3nVtucy2unPQVC3PNxNQfY1zFmDupcempDvD248vHs+m6Jh9iQl+Ef+QrZzd/cV6p2a9sofn4WK9lPGrOBqZGcPTkksHUWX/WhL0UCBr2szoGQ3LH1xL+9EGZQ/80+kFlnUFnvdGL+wBM3d4OQEYdJYxz3FWWgM5sk0WAUxyeWLnNF1cJw5s20JV8cN6VKM1I9ZfEzZ0d042PZChwBXSwsMQ+FLbuM2gpDc8ozp6B8jVH80NWpY1ZyGMx8z2KKSi6Pq5rLK8bYQliUaFmTIjDEC0KUvQoTgYbsjf9svuS2e0lGoFcm4XaxYwuJR+RFnUPhadf5udFYO9iDT+vnot4371VCBSYksudigKTp08SsCiwkh19wdcevr+/4BQq6l4y03ia4OQVSV7Z4t1/AIXKE9LnAH5EJQIzJH+LIEhhxrbRt0cv0jWYXbZYRAFFgKmwu9barINWnM0lifqIyt1N9b58YRL12dqWK+eyoJGqasr68Z6zqnCl5tE6GZfn3+kKAN27EpdGnhEfVKGqlA8GXZbXSwlCqhJwyvnJW5YIUW1BEElSw1rZIonHHSEQvwS2QIGBU6jXeGaUprmKUkVzJ7M0zq6ZKkhUWp+DQm0l+ILdey4SCA5r5B1mPVJifhsCjaCvtDWf2adgNlgNyL0N/3Cust6aGw6OyFCpxzFQkXQekKEhzBOXNNseCuxpocBo4J2bUuqQmlGuO8WVx5S+v3RKw73bxG+ExPXzMScXrWPUlPHTG8WVIjhcNRJixrqyoscmnFGVrA/ed8t39c1oPHxUbT35F0EVbLWFqgqWf4Ak4OBDybJVLi8trU4vD3i/kDxPmIpDKDZbdrjfAATZBfdShJiGAoTvB4kQYBMpo0+qAhx+PLH12cKd6+qt20ZGlHng==','62d0847b0912492257320b57799fd82c090710d3ba5646d32460987090afd125',1,'2026-11-08 00:03:15',NULL);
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
  `token_version` int NOT NULL DEFAULT '0',
  `failed_attempts` int NOT NULL DEFAULT '0',
  `locked_until` datetime DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `registration_no` (`registration_no`),
  KEY `fk_users_role` (`role_id`),
  KEY `fk_users_department` (`department_id`),
  KEY `fk_users_program` (`program_id`),
  CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,1,NULL,NULL,NULL,'System Administrator','admin@test.com','$2b$10$gghhVVbwd.uozh3KI33o5us/TLMiX5sfkg5sBNjNTv33wvKfj9Or6',NULL,0,NULL,'Active','2026-11-28 15:25:01','2026-11-05 17:47:47',0,0,NULL),(2,2,1,1,NULL,'Faculty Member','faculty@test.com','$2b$10$JpvJ3nFfpdp.11gNz0O.GOiNjfdP7hP0HASradJYScSZkCWE.Hd06',NULL,0,NULL,'Active','2026-11-28 15:25:01','2026-11-05 17:47:48',0,0,NULL),(3,3,1,1,NULL,'Head of Department','hod@test.com','$2b$10$ij4QIS0Viz3ws5yvpnQUXuEp/pkDMbUZgFXRLv558ipE9Plt6keHy',NULL,0,NULL,'Active','2026-11-28 15:25:01','2026-11-05 17:47:48',0,0,NULL),(4,4,NULL,NULL,NULL,'Exam Cell Officer','examcell@test.com','$2b$10$7PXdaoVi6XnHfTmDqdEvkeOKOGIKraSCJ1JcCkzWMeotNClA9Ivpi',NULL,0,NULL,'Active','2026-11-28 15:25:01','2026-11-05 17:47:48',0,0,NULL),(5,5,1,1,'RCF-TEST-001','Student User','student@test.com','$2b$10$7gLnDNzJrbu/TgIVGe9yhOZgNYApjVyYeQUwa/Yp07DygfgfQZA5C',NULL,0,NULL,'Active','2026-11-28 15:25:01','2026-11-05 17:47:48',0,0,NULL),(7,6,NULL,NULL,NULL,'Test Invigilator','invigilator@test.com','$2b$10$/UcwmCGkHPE7nXjCzWmFvOMvXV6.QHigqqWcxQqmA1jpnOJXw2jvG',NULL,0,NULL,'Active',NULL,'2026-11-08 22:59:01',0,0,NULL),(8,2,NULL,NULL,NULL,'Updated Name','test1794579607996@example.com','$2b$10$MUKraLBcGt6vkb5JmMkADetghEq9wgb3N1pU5m6VbXp9KdRYCnkr6',NULL,0,NULL,'Inactive',NULL,'2026-11-13 14:20:08',0,0,NULL),(9,2,NULL,NULL,NULL,'Updated Name','test1794579687699@example.com','$2b$10$iGxc8QVbo6HwWnHLtUvU..bzB9gKOJ6KimXr64ldpWpCkoFbXuJVC',NULL,0,NULL,'Inactive',NULL,'2026-11-13 14:21:27',0,0,NULL),(11,5,NULL,NULL,NULL,'Hardening Test','not-an-email','$2b$10$dsbXZ5TmfYioAZyyJzFmbuLhXKPoqioBW6AJavkBn0EA82CD2.IXm',NULL,0,NULL,'Active',NULL,'2026-11-25 04:32:23',0,0,NULL),(13,5,NULL,NULL,NULL,'Hardening Test','hardening1795581627298@example.com','$2b$10$WAOJ4Si.T2Kw2cCFhXw3S.j.R5Jpjpm01W1u99tqFXqKFiT.DjRza',NULL,0,NULL,'Active','2026-11-25 04:40:27','2026-11-25 04:40:27',0,0,NULL),(14,5,NULL,NULL,NULL,'Hardening Test','hardening1795583908988@example.com','$2b$10$ZDRoFlRfLmLgx5agosUTnODpRRFRWbuJLtgfTjTIBSjVj4VONBUMe',NULL,0,NULL,'Active','2026-11-25 05:18:29','2026-11-25 05:18:29',0,0,NULL),(15,5,NULL,NULL,NULL,'Hardening Test','hardening1795875785217@example.com','$2b$10$.nfk.ieW7Tm9VNtuiZ6NlOqYD3pmL/1PHqSeg6a5u5dy7SLk92/LO',NULL,0,NULL,'Active','2026-11-28 14:23:05','2026-11-28 14:23:05',0,0,NULL),(16,5,NULL,NULL,NULL,'Batch5 Test','batch51795879203982@example.com','$2b$10$HM9Ukg021BZifKGEA640J.ZqgGOz7VMY1XwKYTFVTCxh/P9bFIukW',NULL,0,NULL,'Inactive','2026-11-28 15:20:05','2026-11-28 15:20:04',3,0,NULL),(17,5,NULL,NULL,NULL,'Hardening Test','hardening1795879256681@example.com','$2b$10$GIaZffERx.nSuocxkJZFDe606FgKgEJ2uSKiPx.U9UAUtUMX825e.',NULL,0,NULL,'Inactive',NULL,'2026-11-28 15:20:56',0,1,NULL),(18,5,NULL,NULL,NULL,'Hardening Test','hardening1795879433899@example.com','$2b$10$N..SgemRDawwuP.m16DMbecyFoilkEfmmUaH37MK4P8UePaSHSyOe',NULL,0,NULL,'Active','2026-11-28 15:23:54','2026-11-28 15:23:54',0,0,NULL);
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
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `verification_logs`
--

LOCK TABLES `verification_logs` WRITE;
/*!40000 ALTER TABLE `verification_logs` DISABLE KEYS */;
INSERT INTO `verification_logs` VALUES (1,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-08 07:15:47'),(2,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-08 07:15:47'),(3,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-08 07:26:58'),(4,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-08 07:26:58'),(5,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-08 07:30:06'),(6,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-08 07:30:06'),(7,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-11 05:10:03'),(8,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-11 05:10:03'),(9,'Paper','6','042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-14 06:05:22'),(10,'Paper','6','65f0e2ec4ddac033fc4f46c96c30740688042c72e2824c01173f8df15ee9ea68','Tampered','::1','2026-11-14 06:05:22'),(11,'Unknown',NULL,'b270019a00dec896303e2c5d704d46e418b1943376e91bc1fa0fd8e5a3ebdbe6','Not Found','::1','2026-11-14 06:05:22'),(12,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-24 07:46:56'),(13,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-24 07:46:56'),(14,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-25 04:29:22'),(15,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-25 04:29:22'),(16,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-25 04:42:58'),(17,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-25 04:42:58'),(18,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-25 05:18:31'),(19,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-25 05:18:31'),(20,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-28 14:23:14'),(21,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-28 14:23:14'),(22,'Unknown',NULL,'0f6e033b1db3ab58299a406595be564924c0efe36b67aaa6216c6d2723e9cd7a','Not Found','::1','2026-11-28 15:21:55'),(23,'Unknown',NULL,'63ff025fb076a97dfb0660d2be77830e1231b03391296fdff350158a76426f38','Not Found','::1','2026-11-28 15:21:55'),(24,'Paper',NULL,'042d6477ef358267f9ec481fad625f318a0714352be13cc3f70f0eb393f2b289','Authentic','::1','2026-11-28 15:25:02'),(25,'Unknown',NULL,'d686f680f91194da05ec1c6dbf00ca00ed65ab3a587c14fe5c9519ebc367b9d3','Not Found','::1','2026-11-28 15:25:02');
/*!40000 ALTER TABLE `verification_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'blockchain_exam_system'
--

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

-- Dump completed on 2026-11-28 20:25:05
