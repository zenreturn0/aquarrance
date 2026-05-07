-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: aquarrance_db
-- ------------------------------------------------------
-- Server version	5.5.5-10.4.32-MariaDB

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
-- Table structure for table `admin_aquariums`
--

DROP TABLE IF EXISTS `admin_aquariums`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_aquariums` (
  `assignment_id` int(11) NOT NULL AUTO_INCREMENT,
  `admin_id` int(11) NOT NULL,
  `aquarium_id` int(11) NOT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `assigned_by` int(11) DEFAULT NULL,
  PRIMARY KEY (`assignment_id`),
  UNIQUE KEY `unique_admin_aquarium` (`admin_id`,`aquarium_id`),
  KEY `aquarium_id` (`aquarium_id`),
  KEY `assigned_by` (`assigned_by`),
  CONSTRAINT `admin_aquariums_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE CASCADE,
  CONSTRAINT `admin_aquariums_ibfk_2` FOREIGN KEY (`aquarium_id`) REFERENCES `aquariums` (`aquarium_id`) ON DELETE CASCADE,
  CONSTRAINT `admin_aquariums_ibfk_3` FOREIGN KEY (`assigned_by`) REFERENCES `superadmins` (`superadmin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_aquariums`
--

LOCK TABLES `admin_aquariums` WRITE;
/*!40000 ALTER TABLE `admin_aquariums` DISABLE KEYS */;
/*!40000 ALTER TABLE `admin_aquariums` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_audit_trail`
--

DROP TABLE IF EXISTS `admin_audit_trail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_audit_trail` (
  `audit_id` int(11) NOT NULL AUTO_INCREMENT,
  `admin_id` int(11) NOT NULL,
  `action` varchar(100) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`audit_id`),
  KEY `idx_admin_id` (`admin_id`),
  KEY `idx_action` (`action`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_admin_created` (`admin_id`,`created_at`),
  CONSTRAINT `admin_audit_trail_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`admin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_audit_trail`
--

LOCK TABLES `admin_audit_trail` WRITE;
/*!40000 ALTER TABLE `admin_audit_trail` DISABLE KEYS */;
INSERT INTO `admin_audit_trail` VALUES (1,1,'LOGIN','{\"emailOrUsername\":\"zen@mail.com\",\"timestamp\":\"2026-04-30T12:16:09.222Z\"}','2026-04-30 12:16:09'),(2,2,'LOGIN','{\"emailOrUsername\":\"dev\",\"timestamp\":\"2026-04-30T12:47:38.366Z\"}','2026-04-30 12:47:38'),(3,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T12:54:01.862Z\"}','2026-04-30 12:54:01'),(4,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T12:54:10.181Z\"}','2026-04-30 12:54:10'),(5,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T12:54:25.561Z\"}','2026-04-30 12:54:25'),(6,2,'LOGIN','{\"emailOrUsername\":\"dev\",\"timestamp\":\"2026-04-30T12:59:05.538Z\"}','2026-04-30 12:59:05'),(7,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T13:01:09.516Z\"}','2026-04-30 13:01:09'),(8,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T13:01:22.550Z\"}','2026-04-30 13:01:22'),(9,3,'LOGIN','{\"emailOrUsername\":\"lee\",\"timestamp\":\"2026-04-30T13:03:38.502Z\"}','2026-04-30 13:03:38'),(10,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T13:05:41.596Z\"}','2026-04-30 13:05:41'),(11,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T13:06:28.446Z\"}','2026-04-30 13:06:28'),(12,2,'TASK_CREATE','{\"title\":\"Water Change - Weekly\",\"frequency\":\"Weekly\"}','2026-04-30 13:06:28'),(13,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-04-30T13:06:35.098Z\"}','2026-04-30 13:06:35'),(14,2,'TASK_CREATE','{\"title\":\"Task 1 - Maintenance Work\",\"frequency\":\"Daily\"}','2026-04-30 13:06:35'),(15,2,'TASK_CREATE','{\"title\":\"Task 2 - Maintenance Work\",\"frequency\":\"Weekly\"}','2026-04-30 13:06:35'),(16,2,'TASK_CREATE','{\"title\":\"Task 3 - Maintenance Work\",\"frequency\":\"Monthly\"}','2026-04-30 13:06:35'),(17,3,'LOGIN','{\"emailOrUsername\":\"lee\",\"timestamp\":\"2026-04-30T13:12:32.575Z\"}','2026-04-30 13:12:32'),(18,2,'TASK_CREATE','{\"title\":\"Test Cleanup Task\",\"frequency\":\"Weekly\"}','2026-04-30 13:27:58'),(19,2,'TASK_CREATE','{\"title\":\"Test Cleanup Task 2\",\"frequency\":\"Weekly\"}','2026-04-30 13:28:33'),(20,3,'LOGIN','{\"emailOrUsername\":\"lee\",\"timestamp\":\"2026-05-01T07:15:32.276Z\"}','2026-05-01 07:15:32'),(21,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-01T07:46:13.829Z\"}','2026-05-01 07:46:13'),(22,2,'LOGIN','{\"emailOrUsername\":\"dev\",\"timestamp\":\"2026-05-01T13:28:45.999Z\"}','2026-05-01 13:28:46'),(23,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-01T13:30:08.398Z\"}','2026-05-01 13:30:08'),(24,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-06T11:22:54.949Z\"}','2026-05-06 11:22:54'),(25,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-06T11:27:07.353Z\"}','2026-05-06 11:27:07'),(26,1,'LOGIN','{\"emailOrUsername\":\"Eizen \",\"timestamp\":\"2026-05-06T11:29:05.204Z\"}','2026-05-06 11:29:05'),(27,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-06T11:32:23.246Z\"}','2026-05-06 11:32:23'),(28,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-06T11:40:15.585Z\"}','2026-05-06 11:40:15'),(29,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-06T11:42:50.203Z\"}','2026-05-06 11:42:50'),(30,1,'LOGIN','{\"emailOrUsername\":\"Eizen\",\"timestamp\":\"2026-05-06T11:45:45.806Z\"}','2026-05-06 11:45:45'),(31,2,'LOGIN','{\"emailOrUsername\":\"Dev\",\"timestamp\":\"2026-05-06T14:14:47.842Z\"}','2026-05-06 14:14:47'),(32,2,'LOGIN','{\"emailOrUsername\":\"dev\",\"timestamp\":\"2026-05-06T14:15:25.071Z\"}','2026-05-06 14:15:25'),(33,2,'LOGIN','{\"emailOrUsername\":\"dev\",\"timestamp\":\"2026-05-06T14:19:57.910Z\"}','2026-05-06 14:19:57'),(34,2,'LOGIN','{\"emailOrUsername\":\"dev\",\"timestamp\":\"2026-05-06T14:22:55.195Z\"}','2026-05-06 14:22:55');
/*!40000 ALTER TABLE `admin_audit_trail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_reports`
--

DROP TABLE IF EXISTS `admin_reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_reports` (
  `report_id` int(11) NOT NULL AUTO_INCREMENT,
  `admin_id` int(11) NOT NULL,
  `aquarium_id` int(11) NOT NULL,
  `note` text NOT NULL,
  `status` enum('draft','submitted','reviewed') DEFAULT 'submitted',
  `reviewed_by` int(11) DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`report_id`),
  KEY `admin_id` (`admin_id`),
  KEY `aquarium_id` (`aquarium_id`),
  KEY `reviewed_by` (`reviewed_by`),
  CONSTRAINT `admin_reports_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE CASCADE,
  CONSTRAINT `admin_reports_ibfk_2` FOREIGN KEY (`aquarium_id`) REFERENCES `aquariums` (`aquarium_id`) ON DELETE CASCADE,
  CONSTRAINT `admin_reports_ibfk_3` FOREIGN KEY (`reviewed_by`) REFERENCES `superadmins` (`superadmin_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_reports`
--

LOCK TABLES `admin_reports` WRITE;
/*!40000 ALTER TABLE `admin_reports` DISABLE KEYS */;
/*!40000 ALTER TABLE `admin_reports` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admin_tasks`
--

DROP TABLE IF EXISTS `admin_tasks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_tasks` (
  `task_id` int(11) NOT NULL AUTO_INCREMENT,
  `admin_id` int(11) DEFAULT NULL,
  `aquarium_id` int(11) DEFAULT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `priority` enum('low','medium','high') DEFAULT 'medium',
  `status` enum('pending','completed') DEFAULT 'pending',
  `due_date` date DEFAULT NULL,
  `frequency` varchar(50) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `completed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`task_id`),
  KEY `admin_id` (`admin_id`),
  KEY `aquarium_id` (`aquarium_id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `admin_tasks_ibfk_1` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`admin_id`) ON DELETE CASCADE,
  CONSTRAINT `admin_tasks_ibfk_2` FOREIGN KEY (`aquarium_id`) REFERENCES `aquariums` (`aquarium_id`) ON DELETE SET NULL,
  CONSTRAINT `admin_tasks_ibfk_3` FOREIGN KEY (`created_by`) REFERENCES `superadmins` (`superadmin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=36 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_tasks`
--

LOCK TABLES `admin_tasks` WRITE;
/*!40000 ALTER TABLE `admin_tasks` DISABLE KEYS */;
/*!40000 ALTER TABLE `admin_tasks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admins` (
  `admin_id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_by_superadmin` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `iot_pin` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `created_by_superadmin` (`created_by_superadmin`),
  CONSTRAINT `admins_ibfk_1` FOREIGN KEY (`created_by_superadmin`) REFERENCES `superadmins` (`superadmin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` VALUES (1,'Eizen','zen','zen@mail.com','11111111',NULL,1,1,'2026-04-30 12:12:15','2026-05-06 13:25:10','123*'),(2,'Dev','devorha','dev@mail.com','dev123456',NULL,1,2,'2026-04-30 12:46:31','2026-05-06 14:15:09','111*'),(3,'Lee','justine','lee@mail.com','lee123456',NULL,1,2,'2026-04-30 13:03:00','2026-04-30 13:03:00',NULL);
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `aquariums`
--

DROP TABLE IF EXISTS `aquariums`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `aquariums` (
  `aquarium_id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `capacity` int(11) DEFAULT NULL,
  `created_by_superadmin` int(11) DEFAULT NULL,
  `created_by_admin` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `water_type` varchar(50) DEFAULT 'Fresh Water',
  `fish_type` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `aquarium_number` int(11) DEFAULT 1,
  PRIMARY KEY (`aquarium_id`),
  KEY `created_by_superadmin` (`created_by_superadmin`),
  KEY `created_by_admin` (`created_by_admin`),
  CONSTRAINT `aquariums_ibfk_1` FOREIGN KEY (`created_by_superadmin`) REFERENCES `superadmins` (`superadmin_id`),
  CONSTRAINT `aquariums_ibfk_2` FOREIGN KEY (`created_by_admin`) REFERENCES `admins` (`admin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `aquariums`
--

LOCK TABLES `aquariums` WRITE;
/*!40000 ALTER TABLE `aquariums` DISABLE KEYS */;
INSERT INTO `aquariums` VALUES (1,'Ocean Tank',NULL,NULL,NULL,1,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,1),(2,'Tropical Tank',NULL,NULL,NULL,1,NULL,'2026-04-30 14:12:56','2026-05-01 04:58:20','Saltwater',NULL,1,2),(3,'devfish',NULL,NULL,NULL,1,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,3),(4,'Coral Reef',NULL,NULL,NULL,1,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,4),(5,'Goldfish Bowl',NULL,NULL,NULL,1,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,5),(6,'test',NULL,NULL,NULL,2,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,1),(7,'rfgdsaf',NULL,NULL,NULL,2,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,2),(8,'Dev Tank 3',NULL,NULL,NULL,2,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,3),(11,'Lee Tank 1',NULL,NULL,NULL,3,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,1),(12,'Lee Tank 2',NULL,NULL,NULL,3,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,2),(13,'Lee Tank 3',NULL,NULL,NULL,3,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,3),(14,'Lee Tank 4',NULL,NULL,NULL,3,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,4),(15,'Lee Tank 5',NULL,NULL,NULL,3,NULL,'2026-04-30 14:12:56','2026-04-30 14:12:56','Saltwater',NULL,1,5);
/*!40000 ALTER TABLE `aquariums` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `archived_aquariums`
--

DROP TABLE IF EXISTS `archived_aquariums`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `archived_aquariums` (
  `archive_id` int(11) NOT NULL AUTO_INCREMENT,
  `original_aquarium_id` int(11) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `capacity` int(11) DEFAULT NULL,
  `fish_type` varchar(255) DEFAULT NULL,
  `created_by_superadmin` int(11) DEFAULT NULL,
  `created_by_admin` int(11) DEFAULT NULL,
  `archived_by` int(11) DEFAULT NULL,
  `archived_by_role` enum('superadmin','admin') DEFAULT 'admin',
  `archived_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `original_created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`archive_id`),
  KEY `original_aquarium_id` (`original_aquarium_id`),
  KEY `created_by_superadmin` (`created_by_superadmin`),
  KEY `created_by_admin` (`created_by_admin`),
  CONSTRAINT `archived_aquariums_ibfk_1` FOREIGN KEY (`original_aquarium_id`) REFERENCES `aquariums` (`aquarium_id`) ON DELETE SET NULL,
  CONSTRAINT `archived_aquariums_ibfk_2` FOREIGN KEY (`created_by_superadmin`) REFERENCES `superadmins` (`superadmin_id`),
  CONSTRAINT `archived_aquariums_ibfk_3` FOREIGN KEY (`created_by_admin`) REFERENCES `admins` (`admin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `archived_aquariums`
--

LOCK TABLES `archived_aquariums` WRITE;
/*!40000 ALTER TABLE `archived_aquariums` DISABLE KEYS */;
INSERT INTO `archived_aquariums` VALUES (2,NULL,'rfgdsaf',NULL,NULL,NULL,NULL,2,NULL,2,'superadmin','2026-04-30 14:00:39','2026-04-30 13:59:37'),(3,NULL,'Dev Tank 3',NULL,NULL,NULL,NULL,2,NULL,2,'superadmin','2026-04-30 14:00:39','2026-04-30 13:59:37'),(4,NULL,'Dev Tank 4',NULL,NULL,NULL,NULL,2,NULL,2,'superadmin','2026-04-30 14:00:39','2026-04-30 13:59:37'),(5,NULL,'Dev Tank 5',NULL,NULL,NULL,NULL,2,NULL,2,'superadmin','2026-04-30 14:00:39','2026-04-30 13:59:37'),(7,NULL,'Lee Tank 1',NULL,NULL,NULL,NULL,3,NULL,2,'superadmin','2026-04-30 14:12:03','2026-04-30 14:00:01'),(8,NULL,'ddsfcxvx','ddsfcxvx',NULL,50,NULL,2,NULL,2,'superadmin','2026-05-01 05:15:53','2026-05-01 05:15:43'),(9,NULL,'dfdsf','dfdsf',NULL,50,NULL,2,NULL,2,'superadmin','2026-05-01 05:15:53','2026-05-01 05:15:40'),(10,NULL,'Dev Tank 5',NULL,NULL,NULL,NULL,2,NULL,2,'superadmin','2026-05-01 05:15:53','2026-04-30 14:12:56'),(11,NULL,'Dev Tank 4',NULL,NULL,NULL,NULL,2,NULL,2,'superadmin','2026-05-01 05:15:53','2026-04-30 14:12:56');
/*!40000 ALTER TABLE `archived_aquariums` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_trail`
--

DROP TABLE IF EXISTS `audit_trail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_trail` (
  `audit_id` int(11) NOT NULL AUTO_INCREMENT,
  `superadmin_id` int(11) NOT NULL,
  `action` varchar(100) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`audit_id`),
  KEY `idx_superadmin_id` (`superadmin_id`),
  KEY `idx_action` (`action`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_superadmin_created` (`superadmin_id`,`created_at`),
  CONSTRAINT `audit_trail_ibfk_1` FOREIGN KEY (`superadmin_id`) REFERENCES `superadmins` (`superadmin_id`)
) ENGINE=InnoDB AUTO_INCREMENT=222 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_trail`
--

LOCK TABLES `audit_trail` WRITE;
/*!40000 ALTER TABLE `audit_trail` DISABLE KEYS */;
INSERT INTO `audit_trail` VALUES (1,1,'SIGNUP','{\"email\":\"alice@test.com\",\"firstName\":\"Alice\",\"lastName\":\"Smith\",\"companyName\":\"Test Company\",\"timestamp\":\"2026-04-30T11:51:09.065Z\"}','2026-04-30 11:51:09'),(2,1,'LOGIN','{\"emailOrUsername\":\"alice@test.com\",\"timestamp\":\"2026-04-30T11:51:09.111Z\"}','2026-04-30 11:51:09'),(3,2,'SIGNUP','{\"email\":\"bob@test.com\",\"firstName\":\"Bob\",\"lastName\":\"Johnson\",\"companyName\":\"Another Company\",\"timestamp\":\"2026-04-30T11:52:00.643Z\"}','2026-04-30 11:52:00'),(4,1,'LOGIN','{\"emailOrUsername\":\"alice@test.com\",\"timestamp\":\"2026-04-30T12:07:39.906Z\"}','2026-04-30 12:07:39'),(5,1,'VIEW_ADMINS','{}','2026-04-30 12:07:43'),(6,1,'CREATE_AQUARIUM','{\"name\":\"Ocean Tank\",\"water_type\":\"Fresh Water\",\"fish_type\":\"Guppies\",\"aquarium_id\":1}','2026-04-30 12:10:42'),(7,1,'CREATE_AQUARIUM','{\"name\":\"Tropical Tank\",\"water_type\":\"Salt Water\",\"fish_type\":\"Clownfish\",\"aquarium_id\":2}','2026-04-30 12:10:47'),(8,1,'CREATE_AQUARIUM','{\"name\":\"devfish\",\"water_type\":\"Fresh Water\",\"fish_type\":\"Bichir\",\"aquarium_id\":3}','2026-04-30 12:11:32'),(9,1,'VIEW_ADMINS','{}','2026-04-30 12:11:52'),(10,1,'VIEW_ADMINS','{}','2026-04-30 12:11:54'),(11,1,'CREATE_ADMIN','{\"name\":\"zen\",\"email\":\"zen@mail.com\"}','2026-04-30 12:12:15'),(12,1,'VIEW_ADMINS','{}','2026-04-30 12:12:15'),(13,1,'VIEW_ADMINS','{}','2026-04-30 12:12:18'),(14,2,'LOGIN','{\"emailOrUsername\":\"bob@test.com\",\"timestamp\":\"2026-04-30T12:13:19.133Z\"}','2026-04-30 12:13:19'),(15,2,'VIEW_ADMINS','{}','2026-04-30 12:13:23'),(16,2,'CREATE_AQUARIUM','{\"name\":\"test\",\"water_type\":\"Fresh Water\",\"fish_type\":\"Arowana\",\"aquarium_id\":4}','2026-04-30 12:14:07'),(17,2,'VIEW_ADMINS','{}','2026-04-30 12:14:23'),(18,2,'VIEW_ADMINS','{}','2026-04-30 12:14:58'),(19,2,'LOGIN','{\"emailOrUsername\":\"bob@test.com\",\"timestamp\":\"2026-04-30T12:16:37.835Z\"}','2026-04-30 12:16:37'),(20,2,'LOGIN','{\"emailOrUsername\":\"bob@test.com\",\"timestamp\":\"2026-04-30T12:20:30.739Z\"}','2026-04-30 12:20:30'),(21,2,'VIEW_ADMINS','{}','2026-04-30 12:20:34'),(22,2,'VIEW_ADMINS','{}','2026-04-30 12:35:05'),(23,2,'VIEW_ADMINS','{}','2026-04-30 12:35:25'),(24,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:38:32.771Z\"}','2026-04-30 12:38:32'),(25,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T12:38:32.863Z\"}','2026-04-30 12:38:32'),(26,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:39:08.809Z\"}','2026-04-30 12:39:08'),(27,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T12:39:53.907Z\"}','2026-04-30 12:39:53'),(28,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:40:57.977Z\"}','2026-04-30 12:40:57'),(29,2,'VIEW_ADMINS','{}','2026-04-30 12:41:34'),(30,2,'VIEW_ADMINS','{}','2026-04-30 12:41:42'),(31,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:41:56.927Z\"}','2026-04-30 12:41:56'),(32,1,'VIEW_ADMINS','{}','2026-04-30 12:41:58'),(33,1,'VIEW_ADMINS','{}','2026-04-30 12:44:21'),(34,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:45:30.531Z\"}','2026-04-30 12:45:30'),(35,1,'VIEW_ADMINS','{}','2026-04-30 12:45:30'),(36,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T12:45:30.621Z\"}','2026-04-30 12:45:30'),(37,2,'VIEW_ADMINS','{}','2026-04-30 12:45:30'),(38,1,'VIEW_ADMINS','{}','2026-04-30 12:46:12'),(39,1,'CREATE_ADMIN','{\"name\":\"devorha\",\"email\":\"dev@mail.com\"}','2026-04-30 12:46:31'),(40,1,'VIEW_ADMINS','{}','2026-04-30 12:46:32'),(41,2,'LOGIN','{\"emailOrUsername\":\"bob@test.com\",\"timestamp\":\"2026-04-30T12:46:48.227Z\"}','2026-04-30 12:46:48'),(42,2,'VIEW_ADMINS','{}','2026-04-30 12:46:50'),(43,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:48:36.567Z\"}','2026-04-30 12:48:36'),(44,1,'VIEW_ADMINS','{}','2026-04-30 12:48:37'),(45,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T12:54:25.478Z\"}','2026-04-30 12:54:25'),(46,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:01:22.482Z\"}','2026-04-30 13:01:22'),(47,2,'LOGIN','{\"emailOrUsername\":\"bob@test.com\",\"timestamp\":\"2026-04-30T13:02:35.659Z\"}','2026-04-30 13:02:35'),(48,2,'VIEW_ADMINS','{}','2026-04-30 13:02:38'),(49,2,'VIEW_ADMINS','{}','2026-04-30 13:02:41'),(50,2,'CREATE_ADMIN','{\"name\":\"justine\",\"email\":\"lee@mail.com\"}','2026-04-30 13:03:00'),(51,2,'VIEW_ADMINS','{}','2026-04-30 13:03:00'),(52,2,'VIEW_ADMINS','{}','2026-04-30 13:03:08'),(53,2,'VIEW_ADMINS','{}','2026-04-30 13:03:24'),(54,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:03:57.984Z\"}','2026-04-30 13:03:57'),(55,2,'VIEW_ADMINS','{}','2026-04-30 13:12:15'),(56,2,'VIEW_ADMINS','{}','2026-04-30 13:12:19'),(57,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:12:54.191Z\"}','2026-04-30 13:12:54'),(58,1,'TASK_DELETE','{\"taskId\":\"6\"}','2026-04-30 13:13:02'),(59,1,'TASK_DELETE','{\"taskId\":\"7\"}','2026-04-30 13:13:05'),(60,1,'TASK_DELETE','{\"taskId\":\"8\"}','2026-04-30 13:13:07'),(61,1,'TASK_DELETE','{\"taskId\":\"9\"}','2026-04-30 13:13:14'),(62,1,'TASK_CREATE','{\"title\":\"test\",\"frequency\":\"Weekly\"}','2026-04-30 13:13:27'),(63,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:13:54.462Z\"}','2026-04-30 13:13:54'),(64,2,'TASK_CREATE','{\"title\":\"Test Tank Cleaning Task\",\"frequency\":\"Weekly\"}','2026-04-30 13:21:52'),(65,2,'TASK_CREATE','{\"title\":\"Filter Replacement Task\",\"frequency\":\"Monthly\"}','2026-04-30 13:22:01'),(66,2,'TASK_DELETE','{\"taskId\":\"11\"}','2026-04-30 13:22:32'),(67,2,'TASK_DELETE','{\"taskId\":\"12\"}','2026-04-30 13:22:34'),(68,2,'VIEW_ADMINS','{}','2026-04-30 13:22:38'),(69,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:22:48.569Z\"}','2026-04-30 13:22:48'),(70,1,'TASK_DELETE','{\"taskId\":\"10\"}','2026-04-30 13:22:55'),(71,1,'TASK_CREATE','{\"title\":\"test\",\"frequency\":\"Weekly\"}','2026-04-30 13:23:04'),(72,1,'VIEW_ADMINS','{}','2026-04-30 13:23:11'),(73,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:23:26.660Z\"}','2026-04-30 13:23:26'),(74,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:23:42.998Z\"}','2026-04-30 13:23:42'),(75,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:35:06.217Z\"}','2026-04-30 13:35:06'),(76,2,'TASK_DELETE','{\"taskId\":\"14\"}','2026-04-30 13:35:13'),(77,2,'TASK_DELETE','{\"taskId\":\"15\"}','2026-04-30 13:35:15'),(78,2,'TASK_CREATE','{\"title\":\"efde\",\"frequency\":\"Weekly\"}','2026-04-30 13:35:21'),(79,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:35:31.871Z\"}','2026-04-30 13:35:31'),(80,1,'TASK_DELETE','{\"taskId\":\"16\"}','2026-04-30 13:36:04'),(81,1,'TASK_DELETE','{\"taskId\":\"13\"}','2026-04-30 13:36:07'),(82,1,'TASK_CREATE','{\"title\":\"sadsa\",\"frequency\":\"Bi-weekly\"}','2026-04-30 13:36:15'),(83,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:36:28.272Z\"}','2026-04-30 13:36:28'),(84,2,'TASK_CREATE','{\"title\":\"cvcvc\",\"frequency\":\"Weekly\"}','2026-04-30 13:36:38'),(85,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:37:02.006Z\"}','2026-04-30 13:37:02'),(86,1,'VIEW_ADMINS','{}','2026-04-30 13:39:55'),(87,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:40:08.788Z\"}','2026-04-30 13:40:08'),(88,2,'TASK_CREATE','{\"title\":\"Alice Task - Filter Replacement\",\"frequency\":\"Monthly\"}','2026-04-30 13:44:02'),(89,2,'TASK_CREATE','{\"title\":\"Alice - Heater Maintenance\",\"frequency\":\"Monthly\"}','2026-04-30 13:44:56'),(90,2,'TASK_CREATE','{\"title\":\"Alice Task - System Maintenance\",\"frequency\":\"Monthly\"}','2026-04-30 13:46:51'),(91,1,'TASK_CREATE','{\"title\":\"Alice Task - Water Filter Check\",\"frequency\":\"Monthly\"}','2026-04-30 13:47:43'),(92,2,'TASK_CREATE','{\"title\":\"Bob Task - pH Monitor Calibration\",\"frequency\":\"Weekly\"}','2026-04-30 13:47:43'),(93,1,'TASK_CREATE','{\"title\":\"Alice Task - Weekly Filter Check\",\"frequency\":\"Weekly\"}','2026-04-30 13:48:28'),(94,2,'TASK_CREATE','{\"title\":\"Bob Task - pH Sensor Calibration\",\"frequency\":\"Monthly\"}','2026-04-30 13:48:28'),(95,2,'VIEW_ADMINS','{}','2026-04-30 13:53:38'),(96,2,'TASK_DELETE','{\"taskId\":\"29\"}','2026-04-30 13:53:44'),(97,2,'TASK_CREATE','{\"title\":\"sfdsczx\",\"frequency\":\"Weekly\"}','2026-04-30 13:53:51'),(98,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:54:15.350Z\"}','2026-04-30 13:54:15'),(99,1,'TASK_DELETE','{\"taskId\":\"28\"}','2026-04-30 13:54:26'),(100,1,'CREATE_AQUARIUM','{\"name\":\"ady\",\"water_type\":\"Fresh Water\",\"fish_type\":\"Bichir\",\"aquarium_id\":5}','2026-04-30 13:54:45'),(101,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:55:05.274Z\"}','2026-04-30 13:55:05'),(102,2,'VIEW_ADMINS','{}','2026-04-30 13:55:07'),(103,2,'CREATE_AQUARIUM','{\"name\":\"rfgdsaf\",\"water_type\":\"Fresh Water\",\"fish_type\":\"Parrotfish\",\"aquarium_id\":6}','2026-04-30 13:55:31'),(104,2,'VIEW_ADMINS','{}','2026-04-30 13:55:51'),(105,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T13:56:01.870Z\"}','2026-04-30 13:56:01'),(106,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T13:57:13.994Z\"}','2026-04-30 13:57:13'),(107,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"6\"}','2026-04-30 14:00:39'),(108,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"7\"}','2026-04-30 14:00:39'),(109,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"10\"}','2026-04-30 14:00:39'),(110,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"9\"}','2026-04-30 14:00:39'),(111,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"8\"}','2026-04-30 14:00:39'),(112,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-04-30T14:01:34.696Z\"}','2026-04-30 14:01:34'),(113,1,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"4\"}','2026-04-30 14:02:09'),(114,2,'DEACTIVATE_AQUARIUM','{\"aquariumId\":\"4\",\"is_active\":false}','2026-04-30 14:11:09'),(115,2,'DEACTIVATE_AQUARIUM','{\"aquariumId\":\"4\",\"is_active\":false}','2026-04-30 14:11:24'),(116,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"12\"}','2026-04-30 14:12:03'),(117,2,'DEACTIVATE_AQUARIUM','{\"aquariumId\":\"17\",\"is_active\":false}','2026-04-30 14:12:04'),(118,3,'ACTIVATE_AQUARIUM','{\"aquariumId\":\"17\",\"is_active\":true}','2026-04-30 14:12:04'),(119,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-04-30T14:23:56.842Z\"}','2026-04-30 14:23:56'),(120,4,'SIGNUP','{\"email\":\"ady@mail.com\",\"firstName\":\"ady\",\"lastName\":\"of\",\"companyName\":\"\",\"timestamp\":\"2026-04-30T14:24:57.515Z\"}','2026-04-30 14:24:57'),(121,4,'LOGIN','{\"emailOrUsername\":\"ady@mail.com\",\"timestamp\":\"2026-04-30T14:25:06.905Z\"}','2026-04-30 14:25:06'),(122,4,'VIEW_ADMINS','{}','2026-04-30 14:25:19'),(123,4,'VIEW_ADMINS','{}','2026-05-01 04:56:48'),(124,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-05-01T04:57:01.472Z\"}','2026-05-01 04:57:01'),(125,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T04:57:29.534Z\"}','2026-05-01 04:57:29'),(126,1,'DEACTIVATE_AQUARIUM','{\"aquariumId\":\"2\",\"is_active\":false}','2026-05-01 04:58:13'),(127,1,'ACTIVATE_AQUARIUM','{\"aquariumId\":\"2\",\"is_active\":true}','2026-05-01 04:58:20'),(128,1,'VIEW_ADMINS','{}','2026-05-01 04:58:58'),(129,1,'PERMANENT_DELETE_AQUARIUM','{\"archiveId\":\"6\",\"aquariumName\":\"Coral Reef\",\"originalAquariumId\":null}','2026-05-01 05:00:19'),(130,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-05-01T05:01:03.967Z\"}','2026-05-01 05:01:03'),(131,2,'PERMANENT_DELETE_AQUARIUM','{\"archiveId\":\"1\",\"aquariumName\":\"test\",\"originalAquariumId\":null}','2026-05-01 05:01:15'),(132,2,'VIEW_ADMINS','{}','2026-05-01 05:01:24'),(133,2,'TASK_CREATE','{\"title\":\"hjhj\",\"frequency\":\"Weekly\"}','2026-05-01 05:02:10'),(134,2,'VIEW_ADMINS','{}','2026-05-01 05:14:54'),(135,2,'CREATE_AQUARIUM','{\"name\":\"dfdsf\",\"water_type\":\"Fresh Water\",\"fish_type\":null,\"aquarium_id\":16}','2026-05-01 05:15:40'),(136,2,'CREATE_AQUARIUM','{\"name\":\"ddsfcxvx\",\"water_type\":\"Fresh Water\",\"fish_type\":null,\"aquarium_id\":17}','2026-05-01 05:15:43'),(137,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"16\"}','2026-05-01 05:15:53'),(138,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"17\"}','2026-05-01 05:15:53'),(139,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"10\"}','2026-05-01 05:15:53'),(140,2,'ARCHIVE_AQUARIUM','{\"aquariumId\":\"9\"}','2026-05-01 05:15:53'),(141,2,'VIEW_ADMINS','{}','2026-05-01 05:22:08'),(142,2,'TASK_UPDATE','{\"taskId\":\"30\",\"status\":\"completed\"}','2026-05-01 05:22:50'),(143,2,'TASK_UPDATE','{\"taskId\":\"30\",\"status\":\"pending\"}','2026-05-01 05:23:02'),(144,2,'TASK_DELETE','{\"taskId\":\"31\"}','2026-05-01 05:23:12'),(145,2,'TASK_DELETE','{\"taskId\":\"30\"}','2026-05-01 05:23:14'),(146,2,'TASK_CREATE','{\"title\":\"gfhgfh\",\"frequency\":\"Weekly\"}','2026-05-01 05:23:24'),(147,2,'VIEW_ADMINS','{}','2026-05-01 05:24:35'),(148,2,'TASK_CREATE','{\"title\":\"opo;\",\"frequency\":\"Monthly\"}','2026-05-01 05:25:24'),(149,2,'TASK_CREATE','{\"title\":\"o[po\",\"frequency\":\"Bi-weekly\"}','2026-05-01 05:25:41'),(150,2,'TASK_CREATE','{\"title\":\"uuui\",\"frequency\":\"Weekly\"}','2026-05-01 05:25:59'),(151,2,'VIEW_ADMINS','{}','2026-05-01 05:29:35'),(152,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-05-01T05:53:02.853Z\"}','2026-05-01 05:53:02'),(153,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-05-01T06:01:30.823Z\"}','2026-05-01 06:01:30'),(154,2,'LOGIN','{\"emailOrUsername\":\"bob\",\"timestamp\":\"2026-05-01T06:09:32.960Z\"}','2026-05-01 06:09:32'),(155,2,'PROFILE_UPDATE','{\"username\":\"Zenpogi\",\"name\":\"zensopogi\",\"email\":\"zen@test.com\",\"phone\":null}','2026-05-01 06:36:46'),(156,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T06:37:07.894Z\"}','2026-05-01 06:37:07'),(157,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T06:38:13.904Z\"}','2026-05-01 06:38:13'),(158,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T06:42:54.309Z\"}','2026-05-01 06:42:54'),(159,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T06:54:27.754Z\"}','2026-05-01 06:54:27'),(160,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T06:59:12.347Z\"}','2026-05-01 06:59:12'),(161,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T06:59:44.337Z\"}','2026-05-01 06:59:44'),(162,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:00:41.853Z\"}','2026-05-01 07:00:41'),(163,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:01:24.111Z\"}','2026-05-01 07:01:24'),(164,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:02:02.137Z\"}','2026-05-01 07:02:02'),(165,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:02:52.450Z\"}','2026-05-01 07:02:52'),(166,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:03:23.984Z\"}','2026-05-01 07:03:23'),(167,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:03:46.243Z\"}','2026-05-01 07:03:46'),(168,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:04:09.964Z\"}','2026-05-01 07:04:09'),(169,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:04:39.912Z\"}','2026-05-01 07:04:39'),(170,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:05:11.817Z\"}','2026-05-01 07:05:11'),(171,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:09:54.740Z\"}','2026-05-01 07:09:54'),(172,2,'VIEW_ADMINS','{}','2026-05-01 07:11:27'),(173,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:11:38.586Z\"}','2026-05-01 07:11:38'),(174,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T07:12:32.131Z\"}','2026-05-01 07:12:32'),(175,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T07:12:44.181Z\"}','2026-05-01 07:12:44'),(176,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T07:45:34.114Z\"}','2026-05-01 07:45:34'),(177,2,'VIEW_ADMINS','{}','2026-05-01 07:45:37'),(178,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T13:21:32.363Z\"}','2026-05-01 13:21:32'),(179,1,'LOGIN','{\"emailOrUsername\":\"alice\",\"timestamp\":\"2026-05-01T13:21:54.283Z\"}','2026-05-01 13:21:54'),(180,1,'PROFILE_UPDATE','{\"username\":\"LOCALE\",\"name\":\"LOCALE\",\"email\":\"locale@mail.com\",\"phone\":null}','2026-05-01 13:22:24'),(181,1,'LOGIN','{\"emailOrUsername\":\"locale@mail.com\",\"timestamp\":\"2026-05-01T13:23:19.712Z\"}','2026-05-01 13:23:19'),(182,1,'VIEW_ADMINS','{}','2026-05-01 13:23:22'),(183,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T13:26:08.419Z\"}','2026-05-01 13:26:08'),(184,1,'LOGIN','{\"emailOrUsername\":\"locale\",\"timestamp\":\"2026-05-01T13:26:59.768Z\"}','2026-05-01 13:26:59'),(185,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T13:28:04.604Z\"}','2026-05-01 13:28:04'),(186,2,'TASK_DELETE','{\"taskId\":\"32\"}','2026-05-01 13:28:16'),(187,2,'TASK_DELETE','{\"taskId\":\"34\"}','2026-05-01 13:28:18'),(188,2,'TASK_DELETE','{\"taskId\":\"35\"}','2026-05-01 13:28:20'),(189,2,'TASK_DELETE','{\"taskId\":\"33\"}','2026-05-01 13:28:21'),(190,5,'SIGNUP','{\"email\":\"annge@mail.com\",\"firstName\":\"Annge\",\"lastName\":\"castro\",\"companyName\":\"skibidi\",\"timestamp\":\"2026-05-01T13:34:28.455Z\"}','2026-05-01 13:34:28'),(191,5,'LOGIN','{\"emailOrUsername\":\"annge\",\"timestamp\":\"2026-05-01T13:34:43.654Z\"}','2026-05-01 13:34:43'),(192,5,'LOGIN','{\"emailOrUsername\":\"annge\",\"timestamp\":\"2026-05-01T13:37:21.273Z\"}','2026-05-01 13:37:21'),(193,5,'LOGIN','{\"emailOrUsername\":\"annge\",\"timestamp\":\"2026-05-01T13:38:25.622Z\"}','2026-05-01 13:38:25'),(194,1,'LOGIN','{\"emailOrUsername\":\"locale\",\"timestamp\":\"2026-05-01T14:02:08.207Z\"}','2026-05-01 14:02:08'),(195,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-01T14:02:25.464Z\"}','2026-05-01 14:02:25'),(196,2,'VIEW_ADMINS','{}','2026-05-01 14:02:28'),(197,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-02T05:09:26.151Z\"}','2026-05-02 05:09:26'),(198,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-02T05:12:11.150Z\"}','2026-05-02 05:12:11'),(199,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-02T05:14:52.093Z\"}','2026-05-02 05:14:52'),(200,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:09:22.330Z\"}','2026-05-06 12:09:22'),(201,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:13:01.166Z\"}','2026-05-06 12:13:01'),(202,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:21:37.293Z\"}','2026-05-06 12:21:37'),(203,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:24:25.441Z\"}','2026-05-06 12:24:25'),(204,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:32:41.073Z\"}','2026-05-06 12:32:41'),(205,2,'VIEW_ADMINS','{}','2026-05-06 12:35:48'),(206,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:37:48.643Z\"}','2026-05-06 12:37:48'),(207,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:39:34.988Z\"}','2026-05-06 12:39:34'),(208,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T12:40:32.375Z\"}','2026-05-06 12:40:32'),(209,2,'VIEW_ADMINS','{}','2026-05-06 12:40:45'),(210,2,'VIEW_ADMINS','{}','2026-05-06 12:43:19'),(211,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T13:42:33.601Z\"}','2026-05-06 13:42:33'),(212,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T14:03:58.614Z\"}','2026-05-06 14:03:58'),(213,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T14:08:21.540Z\"}','2026-05-06 14:08:21'),(214,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T14:11:03.628Z\"}','2026-05-06 14:11:03'),(215,2,'LOGIN','{\"emailOrUsername\":\"Zenpogi\",\"timestamp\":\"2026-05-06T14:14:02.579Z\"}','2026-05-06 14:14:02'),(216,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-06T14:21:34.085Z\"}','2026-05-06 14:21:34'),(217,2,'VIEW_ADMINS','{}','2026-05-06 14:21:38'),(218,2,'VIEW_ADMINS','{}','2026-05-06 14:22:22'),(219,2,'VIEW_ADMINS','{}','2026-05-06 14:22:25'),(220,2,'LOGIN','{\"emailOrUsername\":\"zenpogi\",\"timestamp\":\"2026-05-06T14:23:27.549Z\"}','2026-05-06 14:23:27'),(221,2,'VIEW_ADMINS','{}','2026-05-06 14:23:30');
/*!40000 ALTER TABLE `audit_trail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chat_sessions`
--

DROP TABLE IF EXISTS `chat_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chat_sessions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `user_role` enum('superadmin','admin') NOT NULL,
  `title` varchar(255) DEFAULT 'Chat Session',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_chat_user` (`user_id`,`user_role`,`updated_at`)
) ENGINE=InnoDB AUTO_INCREMENT=164 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chat_sessions`
--

LOCK TABLES `chat_sessions` WRITE;
/*!40000 ALTER TABLE `chat_sessions` DISABLE KEYS */;
INSERT INTO `chat_sessions` VALUES (1,1,'superadmin','Chat - 4/30/2026','2026-04-30 12:11:17','2026-04-30 12:11:17'),(3,1,'superadmin','Chat - 4/30/2026','2026-04-30 12:12:43','2026-04-30 12:12:43'),(4,2,'superadmin','Chat - 4/30/2026','2026-04-30 12:14:50','2026-04-30 12:14:50'),(5,1,'admin','Chat - 4/30/2026','2026-04-30 12:17:16','2026-04-30 12:17:16'),(8,1,'superadmin','Chat - 4/30/2026','2026-04-30 12:39:09','2026-04-30 12:39:09'),(10,1,'superadmin','Default Session','2026-04-30 12:43:28','2026-04-30 12:43:28'),(11,1,'superadmin','Chat - 4/30/2026','2026-04-30 12:45:18','2026-04-30 12:45:18'),(12,1,'superadmin','Chat - 4/30/2026','2026-04-30 12:46:11','2026-04-30 12:46:11'),(13,2,'admin','Chat - 4/30/2026','2026-04-30 13:01:57','2026-04-30 13:01:57'),(14,1,'superadmin','Chat - 4/30/2026','2026-04-30 13:06:44','2026-04-30 13:06:44'),(17,1,'superadmin','Chat - 4/30/2026','2026-04-30 13:31:23','2026-04-30 13:31:23'),(18,1,'superadmin','Chat - 4/30/2026','2026-04-30 13:34:29','2026-04-30 13:34:29'),(19,1,'superadmin','Chat - 4/30/2026','2026-04-30 13:36:00','2026-04-30 13:36:00'),(20,1,'superadmin','Chat - 4/30/2026','2026-04-30 13:39:53','2026-04-30 13:39:53'),(23,1,'superadmin','Chat - 4/30/2026','2026-04-30 14:02:33','2026-04-30 14:02:33'),(24,1,'superadmin','Chat - 4/30/2026','2026-04-30 14:23:38','2026-04-30 14:23:38'),(25,4,'superadmin','Chat - 4/30/2026','2026-04-30 14:36:09','2026-04-30 14:36:09'),(26,4,'superadmin','Chat - 5/1/2026','2026-05-01 04:56:42','2026-05-01 04:56:42'),(27,1,'superadmin','Chat - 5/1/2026','2026-05-01 05:00:08','2026-05-01 05:00:08'),(34,2,'superadmin','Chat - 5/1/2026','2026-05-01 05:28:15','2026-05-01 05:28:15'),(35,2,'superadmin','Chat - 5/1/2026','2026-05-01 05:29:46','2026-05-01 05:29:46'),(36,2,'superadmin','Chat - 5/1/2026','2026-05-01 05:42:22','2026-05-01 05:42:22'),(37,2,'superadmin','Chat - 5/1/2026','2026-05-01 05:48:16','2026-05-01 05:48:16'),(38,2,'superadmin','Chat - 5/1/2026','2026-05-01 05:53:03','2026-05-01 05:53:03'),(39,2,'superadmin','Chat - 5/1/2026','2026-05-01 05:55:42','2026-05-01 05:55:42'),(40,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:01:05','2026-05-01 06:01:05'),(41,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:01:31','2026-05-01 06:01:31'),(42,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:07:08','2026-05-01 06:07:08'),(43,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:09:33','2026-05-01 06:09:33'),(44,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:11:52','2026-05-01 06:11:52'),(45,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:14:07','2026-05-01 06:14:07'),(46,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:30:35','2026-05-01 06:30:35'),(47,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:30:59','2026-05-01 06:30:59'),(48,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:32:20','2026-05-01 06:32:20'),(49,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:34:38','2026-05-01 06:34:38'),(50,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:35:43','2026-05-01 06:35:43'),(51,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:36:11','2026-05-01 06:36:11'),(52,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:38:14','2026-05-01 06:38:14'),(53,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:39:37','2026-05-01 06:39:37'),(54,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:40:14','2026-05-01 06:40:14'),(55,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:40:34','2026-05-01 06:40:34'),(56,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:54:28','2026-05-01 06:54:28'),(57,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:56:52','2026-05-01 06:56:52'),(58,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:56:54','2026-05-01 06:56:54'),(59,2,'superadmin','Chat - 5/1/2026','2026-05-01 06:57:18','2026-05-01 06:57:18'),(60,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:59:12','2026-05-01 06:59:12'),(61,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:59:44','2026-05-01 06:59:44'),(62,1,'superadmin','Chat - 5/1/2026','2026-05-01 06:59:52','2026-05-01 06:59:52'),(63,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:00:42','2026-05-01 07:00:42'),(64,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:00:50','2026-05-01 07:00:50'),(65,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:01:24','2026-05-01 07:01:24'),(66,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:01:32','2026-05-01 07:01:32'),(67,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:02:02','2026-05-01 07:02:02'),(68,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:02:10','2026-05-01 07:02:10'),(69,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:02:52','2026-05-01 07:02:52'),(70,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:03:00','2026-05-01 07:03:00'),(71,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:03:24','2026-05-01 07:03:24'),(72,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:03:46','2026-05-01 07:03:46'),(73,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:04:10','2026-05-01 07:04:10'),(74,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:04:18','2026-05-01 07:04:18'),(75,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:04:40','2026-05-01 07:04:40'),(76,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:04:48','2026-05-01 07:04:48'),(77,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:05:12','2026-05-01 07:05:12'),(78,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:05:20','2026-05-01 07:05:20'),(79,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:09:55','2026-05-01 07:09:55'),(80,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:10:03','2026-05-01 07:10:03'),(81,2,'superadmin','Chat - 5/1/2026','2026-05-01 07:10:37','2026-05-01 07:10:37'),(82,2,'superadmin','Chat - 5/1/2026','2026-05-01 07:10:56','2026-05-01 07:10:56'),(83,2,'superadmin','Chat - 5/1/2026','2026-05-01 07:11:16','2026-05-01 07:11:16'),(84,2,'superadmin','Chat - 5/1/2026','2026-05-01 07:12:03','2026-05-01 07:12:03'),(85,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:13:11','2026-05-01 07:13:11'),(86,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:14:01','2026-05-01 07:14:01'),(87,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:15:00','2026-05-01 07:15:00'),(88,1,'superadmin','Chat - 5/1/2026','2026-05-01 07:15:21','2026-05-01 07:15:21'),(89,3,'admin','Chat - 5/1/2026','2026-05-01 07:44:57','2026-05-01 07:44:57'),(90,2,'superadmin','Chat - 5/1/2026','2026-05-01 13:19:12','2026-05-01 13:19:12'),(91,1,'admin','Chat - 5/1/2026','2026-05-01 13:21:22','2026-05-01 13:21:22'),(92,1,'superadmin','Chat - 5/1/2026','2026-05-01 13:22:33','2026-05-01 13:22:33'),(93,1,'superadmin','Chat - 5/1/2026','2026-05-01 13:27:56','2026-05-01 13:27:56'),(94,5,'superadmin','Chat - 5/1/2026','2026-05-01 13:36:55','2026-05-01 13:36:55'),(95,5,'superadmin','Chat - 5/1/2026','2026-05-01 13:38:08','2026-05-01 13:38:08'),(96,5,'superadmin','Chat - 5/1/2026','2026-05-01 13:53:36','2026-05-01 13:53:36'),(97,5,'superadmin','Chat - 5/1/2026','2026-05-01 13:54:51','2026-05-01 13:54:51'),(98,5,'superadmin','Chat - 5/1/2026','2026-05-01 13:56:34','2026-05-01 13:56:34'),(99,2,'superadmin','Chat - 5/1/2026','2026-05-01 13:57:12','2026-05-01 13:57:12'),(100,1,'superadmin','Chat - 5/1/2026','2026-05-01 14:02:08','2026-05-01 14:02:08'),(101,2,'superadmin','Chat - 5/2/2026','2026-05-02 05:09:26','2026-05-02 05:09:26'),(102,2,'superadmin','Chat - 5/2/2026','2026-05-02 05:12:11','2026-05-02 05:12:11'),(103,2,'superadmin','Chat - 5/2/2026','2026-05-02 05:12:11','2026-05-02 05:12:11'),(104,2,'superadmin','Chat - 5/2/2026','2026-05-02 05:14:52','2026-05-02 05:14:52'),(105,2,'superadmin','Chat - 5/2/2026','2026-05-02 05:14:52','2026-05-02 05:14:52'),(106,1,'admin','Chat - 5/6/2026','2026-05-06 11:22:55','2026-05-06 11:22:55'),(107,1,'admin','Chat - 5/6/2026','2026-05-06 11:22:55','2026-05-06 11:22:55'),(108,1,'admin','Chat - 5/6/2026','2026-05-06 11:27:07','2026-05-06 11:27:07'),(109,1,'admin','Chat - 5/6/2026','2026-05-06 11:27:07','2026-05-06 11:27:07'),(110,1,'admin','Chat - 5/6/2026','2026-05-06 11:29:05','2026-05-06 11:29:05'),(111,1,'admin','Chat - 5/6/2026','2026-05-06 11:29:05','2026-05-06 11:29:05'),(112,1,'admin','Chat - 5/6/2026','2026-05-06 11:32:23','2026-05-06 11:32:23'),(113,1,'admin','Chat - 5/6/2026','2026-05-06 11:32:23','2026-05-06 11:32:23'),(115,1,'admin','Chat - 5/6/2026','2026-05-06 11:40:15','2026-05-06 11:40:15'),(116,1,'admin','Chat - 5/6/2026','2026-05-06 11:40:38','2026-05-06 11:40:38'),(117,1,'admin','Chat - 5/6/2026','2026-05-06 11:40:46','2026-05-06 11:40:46'),(118,1,'admin','Chat - 5/6/2026','2026-05-06 11:42:50','2026-05-06 11:42:50'),(119,1,'admin','Chat - 5/6/2026','2026-05-06 11:42:50','2026-05-06 11:42:50'),(120,1,'admin','Chat - 5/6/2026','2026-05-06 11:42:52','2026-05-06 11:42:52'),(125,1,'admin','Chat - 5/6/2026','2026-05-06 11:46:03','2026-05-06 11:46:03'),(126,1,'admin','Chat - 5/6/2026','2026-05-06 11:46:10','2026-05-06 11:46:10'),(127,1,'admin','Chat - 5/6/2026','2026-05-06 11:46:31','2026-05-06 11:46:31'),(128,1,'admin','Chat - 5/6/2026','2026-05-06 11:46:40','2026-05-06 11:46:40'),(129,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:09:22','2026-05-06 12:09:22'),(130,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:09:22','2026-05-06 12:09:22'),(131,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:09:39','2026-05-06 12:09:39'),(132,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:13:01','2026-05-06 12:13:01'),(133,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:13:01','2026-05-06 12:13:01'),(134,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:21:37','2026-05-06 12:21:37'),(135,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:21:37','2026-05-06 12:21:37'),(136,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:24:25','2026-05-06 12:24:25'),(137,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:24:25','2026-05-06 12:24:25'),(138,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:32:41','2026-05-06 12:32:41'),(139,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:32:41','2026-05-06 12:32:41'),(140,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:37:49','2026-05-06 12:37:49'),(141,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:37:49','2026-05-06 12:37:49'),(142,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:39:35','2026-05-06 12:39:35'),(143,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:39:35','2026-05-06 12:39:35'),(144,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:40:32','2026-05-06 12:40:32'),(145,2,'superadmin','Chat - 5/6/2026','2026-05-06 12:40:32','2026-05-06 12:40:32'),(146,2,'superadmin','Chat - 5/6/2026','2026-05-06 13:42:34','2026-05-06 13:42:34'),(147,2,'superadmin','Chat - 5/6/2026','2026-05-06 13:42:34','2026-05-06 13:42:34'),(148,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:03:59','2026-05-06 14:03:59'),(149,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:03:59','2026-05-06 14:03:59'),(150,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:08:21','2026-05-06 14:08:21'),(151,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:08:21','2026-05-06 14:08:21'),(152,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:11:04','2026-05-06 14:11:04'),(153,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:11:04','2026-05-06 14:11:04'),(154,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:14:03','2026-05-06 14:14:03'),(155,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:14:03','2026-05-06 14:14:03'),(156,2,'admin','Chat - 5/6/2026','2026-05-06 14:14:48','2026-05-06 14:14:48'),(157,2,'admin','Chat - 5/6/2026','2026-05-06 14:15:25','2026-05-06 14:15:25'),(158,2,'admin','Chat - 5/6/2026','2026-05-06 14:15:25','2026-05-06 14:15:25'),(159,2,'admin','Chat - 5/6/2026','2026-05-06 14:19:58','2026-05-06 14:19:58'),(160,2,'admin','Chat - 5/6/2026','2026-05-06 14:19:58','2026-05-06 14:19:58'),(161,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:21:34','2026-05-06 14:21:34'),(162,2,'admin','Chat - 5/6/2026','2026-05-06 14:22:55','2026-05-06 14:22:55'),(163,2,'superadmin','Chat - 5/6/2026','2026-05-06 14:23:27','2026-05-06 14:23:27');
/*!40000 ALTER TABLE `chat_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chatbot_messages`
--

DROP TABLE IF EXISTS `chatbot_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chatbot_messages` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `session_id` int(11) DEFAULT NULL,
  `user_id` int(11) NOT NULL,
  `user_role` enum('superadmin','admin') NOT NULL,
  `message_type` enum('user','bot') NOT NULL,
  `content` text NOT NULL,
  `link` varchar(512) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_chatbot_user` (`user_id`,`user_role`,`created_at`),
  KEY `idx_chatbot_session` (`session_id`,`created_at`),
  CONSTRAINT `chatbot_messages_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `chat_sessions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=74 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chatbot_messages`
--

LOCK TABLES `chatbot_messages` WRITE;
/*!40000 ALTER TABLE `chatbot_messages` DISABLE KEYS */;
INSERT INTO `chatbot_messages` VALUES (1,3,2,'superadmin','bot','Hello bob! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-04-30 12:13:19'),(2,4,1,'admin','bot','Hello Eizen! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-04-30 12:16:09'),(3,10,1,'superadmin','bot','Hello alice! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-04-30 12:39:09'),(4,12,2,'admin','bot','Hello Dev! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-04-30 12:47:38'),(5,13,3,'admin','bot','Hello Lee! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-04-30 13:03:39'),(6,24,4,'superadmin','bot','Hello ady! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-04-30 14:25:07'),(7,34,2,'superadmin','user','hey',NULL,'2026-05-01 05:28:26'),(8,34,2,'superadmin','bot','Hello! ???? I\'m AquaBot, your aquarium care assistant! I\'m here to help you with all your aquarium needs.\n\nI can assist you with:\n\n???? **Setting up fishtanks**\n   https://thefilipinodoctor.com/article/setting-up-your-first-aquarium\n\n??? **Do\'s and Don\'ts**\n   https://www.aqueon.com/articles/dos-donts\n\n???? **Common problems and how to avoid them**\n   https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them\n\n???? **Water Quality Troubleshooting**\n   https://www.liveaquaria.com/article/35/?aid=35\n\n???? **Maintaining fishtank**\n   https://aquascape.ph/blog/maintaining-aquarium-ph-level/\n\n???? **Saltwater and Freshwater Comparison**\n   https://www.aquariumarchitecture.com/archive/saltwater-aquarium-vs-freshwater/\n\n???? **FishBase**\n   https://www.fishbase.se/search.php\n\nWhat would you like to know about? Just ask me a question! ????',NULL,'2026-05-01 05:28:26'),(9,34,2,'superadmin','user','explain me the analytics of aquarium Dev Tank 3',NULL,'2026-05-01 05:29:23'),(10,34,2,'superadmin','bot','I\'m here to help with aquarium care! I can assist with:\n\n???? **Setting up fishtanks**\n   https://thefilipinodoctor.com/article/setting-up-your-first-aquarium\n\n??? **Do\'s and Don\'ts**\n   https://www.aqueon.com/articles/dos-donts\n\n???? **Common problems and how to avoid them**\n   https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them\n\n???? **Water Quality Troubleshooting**\n   https://www.liveaquaria.com/article/35/?aid=35\n\n???? **Maintaining fishtank**\n   https://aquascape.ph/blog/maintaining-aquarium-ph-level/\n\n???? **Saltwater and Freshwater Comparison**\n   https://www.aquariumarchitecture.com/archive/saltwater-aquarium-vs-freshwater/\n\n???? **FishBase**\n   https://www.fishbase.se/search.php\n\nJust ask me a question about any of these topics! ????',NULL,'2026-05-01 05:29:23'),(11,93,5,'superadmin','bot','Hello annge! ???? Welcome to Aquarrance! I\'m here to help you with your aquarium monitoring needs. How can I assist you today?',NULL,'2026-05-01 13:34:44'),(12,95,5,'superadmin','user','dfgsg',NULL,'2026-05-01 13:47:16'),(13,95,5,'superadmin','bot','Request timeout. Ollama is taking too long to respond. The model might be loading or too slow.',NULL,'2026-05-01 13:48:01'),(14,102,2,'superadmin','user','how are you',NULL,'2026-05-02 05:12:24'),(15,102,2,'superadmin','bot','Chatbot is now powered by Tuqlas. Please use the Tuqlas widget embedded in the application.',NULL,'2026-05-02 05:12:24'),(16,102,2,'superadmin','user','what?',NULL,'2026-05-02 05:12:47'),(17,102,2,'superadmin','bot','Chatbot is now powered by Tuqlas. Please use the Tuqlas widget embedded in the application.',NULL,'2026-05-02 05:12:47'),(18,104,2,'superadmin','user','Water Quality',NULL,'2026-05-02 05:14:53'),(19,104,2,'superadmin','bot','**Water Quality Parameters** ????\n\nEssential parameters to monitor:\n\n??????? **Temperature:** 72-78??F (22-26??C) for most tropical fish\n\n???? **pH Level:** 6.5-7.5 for most freshwater fish\n\n?????? **Ammonia:** 0 ppm (highly toxic)\n\n???? **Nitrite:** 0 ppm (toxic)\n\n???? **Nitrate:** 5-20 ppm (acceptable level)\n\n???? **TDS/GH:** Depends on fish species\n\nTest regularly using quality test kits. High ammonia or nitrite indicates cycle issues.\n\nTroubleshooting: https://www.liveaquaria.com/article/35/?aid=35','https://www.liveaquaria.com/article/35/?aid=35','2026-05-02 05:14:53'),(20,104,2,'superadmin','user','how are you',NULL,'2026-05-02 05:15:04'),(21,104,2,'superadmin','bot','I\'m Aquassistance, your aquarium care expert! ????\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know about aquarium care?',NULL,'2026-05-02 05:15:04'),(22,104,2,'superadmin','user','whats my name',NULL,'2026-05-02 05:15:34'),(23,104,2,'superadmin','bot','I\'m Aquassistance, your aquarium care expert! ????\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know about aquarium care?',NULL,'2026-05-02 05:15:34'),(24,106,1,'admin','user','Setting up fishtanks',NULL,'2026-05-06 11:22:59'),(25,106,1,'admin','bot','**Setting Up Your First Aquarium** ????\n\n??? **DO\'s:**\n??? Choose appropriate tank size (minimum 20 gallons for beginners)\n??? Use dechlorinated water\n??? Cycle the tank for 6-8 weeks before adding fish\n??? Install proper filtration and aeration\n??? Add substrate and live plants\n\n??? **DON\'Ts:**\n??? Rush the nitrogen cycle\n??? Overcrowd the tank\n??? Use tap water directly\n??? Skip maintenance routines\n\nFor detailed guide, visit: https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','2026-05-06 11:22:59'),(26,108,1,'admin','user','Do\'s and Don\'ts',NULL,'2026-05-06 11:27:09'),(27,108,1,'admin','bot','**Aquarium Do\'s and Don\'ts** ??????\n\n**DO:**\n??? Perform 25-30% weekly water changes\n??? Test water parameters regularly\n??? Feed fish once or twice daily (only what they can eat in 2-3 minutes)\n??? Clean filter media in old tank water\n??? Quarantine new fish before adding to main tank\n\n**DON\'T:**\n??? Overfeed - causes water quality issues\n??? Use soap or chemicals to clean\n??? Perform large water changes suddenly\n??? Mix incompatible fish species\n??? Place tank in direct sunlight\n\nLearn more: https://www.aqueon.com/articles/dos-donts','https://www.aqueon.com/articles/dos-donts','2026-05-06 11:27:09'),(28,111,1,'admin','user','Setting up fishtanks',NULL,'2026-05-06 11:29:06'),(29,111,1,'admin','bot','**Setting Up Your First Aquarium** ????\n\n??? **DO\'s:**\n??? Choose appropriate tank size (minimum 20 gallons for beginners)\n??? Use dechlorinated water\n??? Cycle the tank for 6-8 weeks before adding fish\n??? Install proper filtration and aeration\n??? Add substrate and live plants\n\n??? **DON\'Ts:**\n??? Rush the nitrogen cycle\n??? Overcrowd the tank\n??? Use tap water directly\n??? Skip maintenance routines\n\nFor detailed guide, visit: https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','2026-05-06 11:29:06'),(30,111,1,'admin','user','IS THAT IT',NULL,'2026-05-06 11:29:24'),(31,111,1,'admin','bot','I\'m Aquassistance, your aquarium care expert! ????\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know about aquarium care?',NULL,'2026-05-06 11:29:24'),(32,111,1,'admin','user','why',NULL,'2026-05-06 11:29:32'),(33,111,1,'admin','bot','I\'m Aquassistance, your aquarium care expert! ????\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know about aquarium care?',NULL,'2026-05-06 11:29:32'),(34,111,1,'admin','user','Common problem',NULL,'2026-05-06 11:29:51'),(35,111,1,'admin','bot','I\'m Aquassistance, your aquarium care expert! ????\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know about aquarium care?',NULL,'2026-05-06 11:29:51'),(36,111,1,'admin','user','hello',NULL,'2026-05-06 11:30:27'),(37,111,1,'admin','bot','I\'m Aquassistance, your aquarium care expert! ????\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know about aquarium care?',NULL,'2026-05-06 11:30:27'),(38,112,1,'admin','user','Do\'s and Don\'ts',NULL,'2026-05-06 11:32:25'),(39,112,1,'admin','bot','??? DO\'s:\n??? Perform 25-30% weekly water changes\n??? Test water parameters regularly\n??? Feed fish once or twice daily\n??? Clean filter media in old tank water\n??? Quarantine new fish before adding\n\n??? DON\'Ts:\n??? Overfeed (causes water quality issues)\n??? Use soap or chemicals to clean\n??? Perform large water changes suddenly\n??? Mix incompatible fish species\n??? Place tank in direct sunlight','https://www.aqueon.com/articles/dos-donts','2026-05-06 11:32:25'),(40,112,1,'admin','user','Really',NULL,'2026-05-06 11:32:31'),(41,112,1,'admin','bot','???? Hi! I\'m Aquassistance, your aquarium care expert!\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know?',NULL,'2026-05-06 11:32:31'),(46,116,1,'admin','user','Common problems',NULL,'2026-05-06 11:40:40'),(47,116,1,'admin','bot','?????? COMMON AQUARIUM PROBLEMS\n\n???? Fish Gasping at Surface\n??? Poor oxygen; check aeration\n\n??????? Cloudy Water\n??? Bacterial bloom; 25% water change\n\n???? Yellow/Brown Water\n??? Tannins; use activated carbon\n\n???? White Spots on Fish\n??? Ich disease; isolate, raise temp\n\n???? Algae Overgrowth\n??? Reduce light, increase water changes\n\n???? Fish Dying\n??? Check parameters, test ammonia','https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them','2026-05-06 11:40:40'),(48,126,1,'admin','user','Maintenance',NULL,'2026-05-06 11:46:20'),(49,126,1,'admin','bot','???? AQUARIUM MAINTENANCE SCHEDULE\n\n???? DAILY:\n??? Check water temperature\n??? Observe fish behavior\n??? Feed appropriately\n\n???? WEEKLY:\n??? 25-30% water change\n??? Clean filter media\n??? Test parameters\n??? Remove uneaten food\n\n???? MONTHLY:\n??? Deep clean substrate\n??? Clean tank walls\n??? Check equipment\n??? Trim live plants\n\n???? QUARTERLY:\n??? Replace filter cartridge\n??? Deep clean decorations','https://aquascape.ph/blog/maintaining-aquarium-ph-level/','2026-05-06 11:46:20'),(50,128,1,'admin','user','Setting up fishtanks',NULL,'2026-05-06 11:46:40'),(51,128,1,'admin','bot','???? SETTING UP YOUR FIRST AQUARIUM\n\n??? DO\'s:\n??? Choose appropriate tank size (20+ gallons for beginners)\n??? Use dechlorinated water\n??? Cycle tank for 6-8 weeks before adding fish\n??? Install proper filtration and aeration\n??? Add substrate and live plants\n\n??? DON\'Ts:\n??? Rush the nitrogen cycle\n??? Overcrowd the tank\n??? Use tap water directly\n??? Skip maintenance routines','https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','2026-05-06 11:46:41'),(52,129,2,'superadmin','user','Setting up fishtanks',NULL,'2026-05-06 12:09:24'),(53,129,2,'superadmin','bot','???? SETTING UP YOUR FIRST AQUARIUM\n\n??? DO\'s:\n??? Choose appropriate tank size (20+ gallons for beginners)\n??? Use dechlorinated water\n??? Cycle tank for 6-8 weeks before adding fish\n??? Install proper filtration and aeration\n??? Add substrate and live plants\n\n??? DON\'Ts:\n??? Rush the nitrogen cycle\n??? Overcrowd the tank\n??? Use tap water directly\n??? Skip maintenance routines','https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','2026-05-06 12:09:24'),(54,129,2,'superadmin','user','Maintenance',NULL,'2026-05-06 12:09:36'),(55,129,2,'superadmin','bot','???? AQUARIUM MAINTENANCE SCHEDULE\n\n???? DAILY:\n??? Check water temperature\n??? Observe fish behavior\n??? Feed appropriately\n\n???? WEEKLY:\n??? 25-30% water change\n??? Clean filter media\n??? Test parameters\n??? Remove uneaten food\n\n???? MONTHLY:\n??? Deep clean substrate\n??? Clean tank walls\n??? Check equipment\n??? Trim live plants\n\n???? QUARTERLY:\n??? Replace filter cartridge\n??? Deep clean decorations','https://aquascape.ph/blog/maintaining-aquarium-ph-level/','2026-05-06 12:09:36'),(56,132,2,'superadmin','user','Common problems',NULL,'2026-05-06 12:13:03'),(57,132,2,'superadmin','bot','?????? COMMON AQUARIUM PROBLEMS\n\n???? Fish Gasping at Surface\n??? Poor oxygen; check aeration\n\n??????? Cloudy Water\n??? Bacterial bloom; 25% water change\n\n???? Yellow/Brown Water\n??? Tannins; use activated carbon\n\n???? White Spots on Fish\n??? Ich disease; isolate, raise temp\n\n???? Algae Overgrowth\n??? Reduce light, increase water changes\n\n???? Fish Dying\n??? Check parameters, test ammonia','https://www.aqueon.com/articles/15-common-fish-tank-problems-and-how-to-avoid-them','2026-05-06 12:13:03'),(58,132,2,'superadmin','user','hello',NULL,'2026-05-06 12:13:15'),(59,132,2,'superadmin','bot','???? Hi! I\'m Aquassistance, your aquarium care expert!\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know?',NULL,'2026-05-06 12:13:15'),(60,132,2,'superadmin','user','what is tilapia',NULL,'2026-05-06 12:13:39'),(61,132,2,'superadmin','bot','???? Hi! I\'m Aquassistance, your aquarium care expert!\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know?',NULL,'2026-05-06 12:13:39'),(62,134,2,'superadmin','user','Hello',NULL,'2026-05-06 12:21:47'),(63,134,2,'superadmin','bot','???? Hi! I\'m Aquassistance, your aquarium care expert!\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know?',NULL,'2026-05-06 12:21:47'),(64,134,2,'superadmin','user','what is tilapia',NULL,'2026-05-06 12:21:59'),(65,134,2,'superadmin','bot','???? Hi! I\'m Aquassistance, your aquarium care expert!\n\nI can help you with:\n??? Setting up fishtanks\n??? Do\'s and Don\'ts\n??? Common problems\n??? Water Quality\n??? Maintenance\n\nWhat would you like to know?',NULL,'2026-05-06 12:21:59'),(66,136,2,'superadmin','user','what is tilapia',NULL,'2026-05-06 12:24:31'),(67,136,2,'superadmin','bot','???? TILAPIA FISH GUIDE\n\n???? BASIC INFO:\n??? Size: 4-10 inches (species dependent)\n??? Tank: 40+ gallons for single, 75+ for pairs\n??? Lifespan: 5-8 years\n??? Temperature: 77-82??F\n\n??? CHARACTERISTICS:\n??? Hardy & fast-growing\n??? Excellent for beginners (once established)\n??? Can be aggressive & territorial\n??? Prolific breeders\n??? Great for aquaponics systems\n\n??????? DIET:\n??? Omnivorous - pellets, vegetables, insects\n??? High protein needs\n??? Will eat aquatic plants\n??? Feed 2-3 times daily\n\n?????? IMPORTANT:\n??? Aggressive toward smaller fish\n??? Males territorial, may fight\n??? Need quality filtration (heavy waste)\n??? Keep separate if aggression issues','https://www.liveaquaria.com/article/176/','2026-05-06 12:24:32'),(68,138,2,'superadmin','user','gourami',NULL,'2026-05-06 12:32:46'),(69,138,2,'superadmin','bot','???? GOURAMI FISH ???? FRESHWATER\n\n???? DWARF: 2\" | 10+ gal | Peaceful | BEST for community\n???? HONEY: 1.5\" | 5+ gal | Shy, good for planted tanks\n???? BLUE: 4-5\" | 20+ gal | Semi-aggressive, colorful\n\n??? Labyrinth fish (breathe air), interactive\n?????? Males may fight, need surface access, prefer planted tanks\n??????? Feed quality food 1-2x daily, temp 72-82??F','https://www.aqueon.com/articles/dwarf-gourami','2026-05-06 12:32:46'),(70,157,2,'admin','user','Setting up fishtanks',NULL,'2026-05-06 14:15:33'),(71,157,2,'admin','bot','???? SETTING UP YOUR FIRST AQUARIUM\n\n??? DO\'s:\n??? Choose appropriate tank size (20+ gallons for beginners)\n??? Use dechlorinated water\n??? Cycle tank for 6-8 weeks before adding fish\n??? Install proper filtration and aeration\n??? Add substrate and live plants\n\n??? DON\'Ts:\n??? Rush the nitrogen cycle\n??? Overcrowd the tank\n??? Use tap water directly\n??? Skip maintenance routines','https://thefilipinodoctor.com/article/setting-up-your-first-aquarium','2026-05-06 14:15:33'),(72,159,2,'admin','user','analytics',NULL,'2026-05-06 14:20:10'),(73,159,2,'admin','bot','???? AQUARIUMS ANALYTICS & MONITORING\n\n???? WHAT IS ANALYTICS?\nAnalytics tracks your aquarium\'s water quality over time. Monitor sensor data trends to catch problems early!\n\n???? KEY METRICS TO TRACK:\n\n??????? TEMPERATURE\n??? Ideal: 72-78??F for freshwater\n??? Trends: Should be stable (??2??F)\n??? Why track: Fish stress in extreme temps\n??? Action: If rising/falling = check heater/cooler\n\n???? pH LEVEL\n??? Ideal FW: 6.5-7.5 | Ideal SW: 8.0-8.4\n??? Trends: Gradual decline is normal (needs buffer)\n??? Why track: Sudden drops = ammonia spike\n??? Action: Water change if pH < 6.0 or > 8.0\n\n?????? AMMONIA (NH3)\n??? Ideal: 0 ppm (toxic at any level!)\n??? Trends: Should stay at zero after cycling\n??? Why track: Rising ammonia = cycle crash\n??? Action: 25-50% water change immediately!\n\n???? NITRITE (NO2-)\n??? Ideal: 0 ppm (highly toxic!)\n??? Trends: Should stay at zero after cycling\n??? Why track: Indicates cycle problem\n??? Action: Large water change + reduce feeding\n\n???? NITRATE (NO3-)\n??? Ideal: < 20 ppm | Acceptable: < 40 ppm\n??? Trends: Slowly rises over weeks\n??? Why track: Accumulates from fish waste\n??? Action: Water changes when > 40 ppm\n\n???? TDS (Total Dissolved Solids)\n??? Freshwater: 50-300 ppm (varies by region)\n??? Saltwater: 30,000-40,000 ppm\n??? Trends: Should be stable\n??? Why track: Indicates mineral buildup\n??? Action: Water change if TDS climbs too high\n\n??????? TURBIDITY (Water Clarity)\n??? Ideal: 0-5 NTU (clear water)\n??? Trends: Should be stable (not cloudy)\n??? Why track: Cloudiness = bacterial bloom\n??? Action: 25% water change + reduce feeding\n\n???? TIME RANGES:\n\n??? DAILY VIEW\n??? See last 7 days of data\n??? Good for: Spotting sudden changes\n??? Watch for: Spikes = problems!\n??? Best for: Daily monitoring\n\n???? WEEKLY VIEW  \n??? See last 4 weeks of data\n??? Good for: Spotting trends & patterns\n??? Watch for: Gradual increases\n??? Best for: Long-term stability\n\n??????? MONTHLY VIEW\n??? See last 6 months of data\n??? Good for: Overall aquarium health\n??? Watch for: Seasonal patterns\n??? Best for: Planning maintenance\n\n???? HOW TO USE ANALYTICS:\n\n1?????? CHECK DAILY - Quick health check\n2?????? COMPARE TRENDS - Is ammonia rising?\n3?????? ACT EARLY - Fix problems before fish die\n4?????? LOG CHANGES - Note water changes, feeding adjustments\n5?????? PREVENT CRISIS - Data saves your fish!\n\n?????? RED FLAGS IN ANALYTICS:\n\n???? Ammonia/Nitrite > 0 = Water change NOW!\n???? pH dropping fast = Cycle crashing\n???? Temp swings > 5??F = Heater problem?\n???? TDS climbing fast = Overstocking/overfeeding\n??? Turbidity increasing = Bacterial bloom\n\n??? HEALTHY SIGNS:\n\n??? All parameters stable day-to-day\n??? Ammonia & Nitrite always zero\n??? Nitrate slowly increasing (normal!)\n??? pH stable (slight drop OK after months)\n??? Temperature consistent\n??? Clear water (turbidity low)\n\n???? PRO TIPS:\n\n??? Test water 2-3x per week initially\n??? Keep a log to track changes\n??? Screenshot analytics weekly\n??? Share trends with your vet if fish sick\n??? Better data = Better decisions!','https://www.aqueon.com/articles/aquarium-water-quality','2026-05-06 14:20:10');
/*!40000 ALTER TABLE `chatbot_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_settings`
--

DROP TABLE IF EXISTS `company_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_settings` (
  `setting_id` int(11) NOT NULL AUTO_INCREMENT,
  `superadmin_id` int(11) NOT NULL,
  `company_name` varchar(255) DEFAULT NULL,
  `company_logo` varchar(500) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `superadmin_id` (`superadmin_id`),
  CONSTRAINT `company_settings_ibfk_1` FOREIGN KEY (`superadmin_id`) REFERENCES `superadmins` (`superadmin_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_settings`
--

LOCK TABLES `company_settings` WRITE;
/*!40000 ALTER TABLE `company_settings` DISABLE KEYS */;
INSERT INTO `company_settings` VALUES (1,2,'Aquarrance','/uploads/logos/1777615785104-49691.png','2026-05-01 07:11:10'),(2,1,'LOCALe','/uploads/logos/1777619633151-726876.png','2026-05-01 07:15:15');
/*!40000 ALTER TABLE `company_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sensor_readings`
--

DROP TABLE IF EXISTS `sensor_readings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sensor_readings` (
  `reading_id` int(11) NOT NULL AUTO_INCREMENT,
  `aquarium_id` int(11) NOT NULL,
  `sensor` varchar(100) NOT NULL,
  `value` float NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`reading_id`),
  KEY `idx_aquarium` (`aquarium_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `sensor_readings_ibfk_1` FOREIGN KEY (`aquarium_id`) REFERENCES `aquariums` (`aquarium_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=456 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sensor_readings`
--

LOCK TABLES `sensor_readings` WRITE;
/*!40000 ALTER TABLE `sensor_readings` DISABLE KEYS */;
/*!40000 ALTER TABLE `sensor_readings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `superadmins`
--

DROP TABLE IF EXISTS `superadmins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `superadmins` (
  `superadmin_id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `iot_pin` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`superadmin_id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `superadmins`
--

LOCK TABLES `superadmins` WRITE;
/*!40000 ALTER TABLE `superadmins` DISABLE KEYS */;
INSERT INTO `superadmins` VALUES (1,'LOCALE','LOCALE','locale@mail.com','password123',NULL,'2026-04-30 11:51:09','2026-05-01 13:22:24',NULL),(2,'Zenpogi','zensopogi','zen@test.com','password123',NULL,'2026-04-30 11:52:00','2026-05-06 13:25:33','321*'),(3,'Lee','','lee@test.com','password123',NULL,'2026-04-30 14:00:01','2026-04-30 14:00:01',NULL),(4,'ady','ady of','ady@mail.com','ady12345',NULL,'2026-04-30 14:24:57','2026-04-30 14:24:57',NULL),(5,'annge','Annge castro','annge@mail.com','11111111',NULL,'2026-05-01 13:34:28','2026-05-01 13:34:28',NULL);
/*!40000 ALTER TABLE `superadmins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tasks_images`
--

DROP TABLE IF EXISTS `tasks_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tasks_images` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `task_id` int(11) NOT NULL,
  `image_filename` varchar(255) NOT NULL,
  `image_path` varchar(512) NOT NULL,
  `uploaded_by` int(11) DEFAULT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `file_size` int(11) DEFAULT NULL,
  `mime_type` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_task_id` (`task_id`),
  KEY `uploaded_by` (`uploaded_by`),
  CONSTRAINT `tasks_images_ibfk_1` FOREIGN KEY (`task_id`) REFERENCES `admin_tasks` (`task_id`) ON DELETE CASCADE,
  CONSTRAINT `tasks_images_ibfk_2` FOREIGN KEY (`uploaded_by`) REFERENCES `admins` (`admin_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tasks_images`
--

LOCK TABLES `tasks_images` WRITE;
/*!40000 ALTER TABLE `tasks_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `tasks_images` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-08  3:08:39
