
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `event_publisher` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `event_publisher`;
DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `categories` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `parent_key` int(10) unsigned NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `parent_id` int(10) unsigned DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_parent_name` (`parent_key`,`name`),
  KEY `parent_id` (`parent_id`),
  CONSTRAINT `categories_ibfk_1` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,'Music',0,'2026-12-29 15:29:40','2026-12-29 15:29:40',NULL),(2,'Jazz',1,'2026-12-29 15:29:40','2026-12-29 15:29:40',1),(3,'Classical',1,'2026-12-29 15:29:40','2026-12-29 15:29:40',1),(4,'Hindustani',3,'2026-12-29 15:29:40','2026-12-29 15:29:40',3),(5,'Carnatic',3,'2026-12-29 15:29:40','2026-12-29 15:29:40',3),(6,'Food and drink',0,'2026-12-29 15:29:40','2026-12-29 15:29:40',NULL),(7,'Street food',6,'2026-12-29 15:29:40','2026-12-29 15:29:40',6),(8,'Sports',0,'2026-12-29 15:29:40','2026-12-29 15:29:40',NULL),(9,'Running',8,'2026-12-29 15:29:40','2026-12-29 15:29:40',8),(10,'10K',9,'2026-12-29 15:29:40','2026-12-29 15:29:40',9),(11,'Marathon',9,'2026-12-29 15:29:40','2026-12-29 15:29:40',9),(12,'Technology',0,'2026-12-29 15:29:40','2026-12-29 15:29:40',NULL),(13,'Web development',12,'2026-12-29 15:29:40','2026-12-29 15:29:40',12),(14,'Backend',13,'2026-12-29 15:29:40','2026-12-29 15:29:40',13),(15,'Frontend',13,'2026-12-29 15:29:40','2026-12-29 15:29:40',13),(16,'Workshops',0,'2026-12-29 15:29:40','2026-12-29 15:29:40',NULL),(17,'Crafts',16,'2026-12-29 15:29:40','2026-12-29 15:29:40',16),(18,'Pottery',17,'2026-12-29 15:29:40','2026-12-29 15:29:40',17);
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `event_media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `event_media` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `filename` varchar(100) NOT NULL,
  `original_name` varchar(255) NOT NULL,
  `mime_type` varchar(50) NOT NULL,
  `size` int(10) unsigned NOT NULL,
  `created_at` datetime NOT NULL,
  `event_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `event_id` (`event_id`),
  CONSTRAINT `event_media_ibfk_1` FOREIGN KEY (`event_id`) REFERENCES `events` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `event_media` WRITE;
/*!40000 ALTER TABLE `event_media` DISABLE KEYS */;
INSERT INTO `event_media` VALUES (1,'sample-jazz-1.jpg','jazz-1.jpg','image/jpeg',36677,'2026-12-29 15:29:40',1),(2,'sample-jazz-2.jpg','jazz-2.jpg','image/jpeg',38544,'2026-12-29 15:29:40',1),(3,'sample-jazz-3.jpg','jazz-3.jpg','image/jpeg',31848,'2026-12-29 15:29:40',1),(4,'sample-run-1.jpg','run-1.jpg','image/jpeg',25102,'2026-12-29 15:29:40',2),(5,'sample-run-2.jpg','run-2.jpg','image/jpeg',66653,'2026-12-29 15:29:40',2),(6,'sample-food-1.jpg','food-1.jpg','image/jpeg',41843,'2026-12-29 15:29:40',3),(7,'sample-food-2.jpg','food-2.jpg','image/jpeg',43424,'2026-12-29 15:29:40',3),(8,'sample-meetup-1.jpg','meetup-1.jpg','image/jpeg',45163,'2026-12-29 15:29:40',4),(9,'sample-meetup-2.jpg','meetup-2.jpg','image/jpeg',34333,'2026-12-29 15:29:40',4),(10,'sample-pottery-1.jpg','pottery-1.jpg','image/jpeg',18555,'2026-12-29 15:29:40',5),(11,'sample-pottery-2.jpg','pottery-2.jpg','image/jpeg',37130,'2026-12-29 15:29:40',5),(12,'sample-raga-1.jpg','raga-1.jpg','image/jpeg',34437,'2026-12-29 15:29:40',6);
/*!40000 ALTER TABLE `event_media` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `events` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `title` varchar(150) NOT NULL,
  `description` text NOT NULL,
  `publish_at` datetime NOT NULL,
  `timezone` varchar(64) NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `deleted_at` datetime DEFAULT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `category_id` int(10) unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`),
  KEY `category_id` (`category_id`),
  KEY `ix_events_deleted_publish` (`deleted_at`,`publish_at`),
  CONSTRAINT `events_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `events_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
INSERT INTO `events` VALUES (1,'Jazz night at the boathouse','Two sets from a five-piece band on the riverside deck. Doors open at 7 pm and seating is first come, first served.','2026-12-29 10:29:00','Asia/Kolkata','2026-12-29 15:29:40','2026-12-29 15:29:40',NULL,2,2),(2,'Riverside sunrise 10K','A flat, traffic-free loop along the river. Water stations every 2.5 km and breakfast at the finish line.','2026-12-28 12:29:00','America/New_York','2026-12-29 15:29:40','2026-12-29 15:29:40',NULL,3,10),(3,'Old town street food walk','Eight stalls in three hours with a local guide. Come hungry, and tell us about allergies when you book.','2026-12-28 06:29:00','Asia/Kolkata','2026-12-29 15:29:40','2026-12-29 15:29:40',NULL,2,7),(4,'Backend developers meetup','Three short talks on queues, time zones and database indexes, followed by open questions and pizza.','2027-06-30 15:29:00','America/New_York','2026-12-29 15:29:40','2026-12-29 15:29:40',NULL,3,14),(5,'First bowl: wheel pottery for beginners','Learn to centre clay and throw a small bowl. We glaze and fire it for you to collect two weeks later.','2027-12-29 15:29:00','Asia/Kolkata','2026-12-29 15:29:40','2026-12-29 15:29:40',NULL,2,18),(6,'Morning raga recital','An hour of morning ragas on sitar and tabla. This one sits in the trash so that restoring can be tried.','2026-12-25 15:29:00','Asia/Kolkata','2026-12-29 15:29:40','2026-12-29 15:29:40','2026-12-29 15:29:40',2,4);
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `sessions` (
  `id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `browser` varchar(50) NOT NULL,
  `os` varchar(50) NOT NULL,
  `ip` varchar(45) DEFAULT NULL,
  `ended_at` datetime DEFAULT NULL,
  `end_reason` enum('replaced','logout') DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `user_id` int(10) unsigned NOT NULL,
  `replaced_by_id` char(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `replaced_by_id` (`replaced_by_id`),
  KEY `ix_sessions_user_ended` (`user_id`,`ended_at`),
  CONSTRAINT `sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `sessions_ibfk_2` FOREIGN KEY (`replaced_by_id`) REFERENCES `sessions` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `username` varchar(50) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(100) NOT NULL,
  `role` enum('admin','user') NOT NULL DEFAULT 'user',
  `timezone` varchar(64) NOT NULL DEFAULT 'UTC',
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Asha Admin','admin','admin@example.com','$2b$10$bhRqdF//qgvlsxYbCG9U0u3uksJIQ4syTBXUeKYbB85VEX49BCRSC','admin','Asia/Kolkata','2026-12-29 15:29:39','2026-12-29 15:29:39'),(2,'User A','usera','usera@example.com','$2b$10$Qj0Nn1iUZqVwS5UVYtajLO4nKKS75QnEZboo1Cpe1PcvtnPYcS.FW','user','Asia/Kolkata','2026-12-29 15:29:40','2026-12-29 15:29:40'),(3,'User B','userb','userb@example.com','$2b$10$/q8CKHa9Pck1Oz46JybRYeyUW.WxMcP19tG3WYiGcUiGRyPbgRDTS','user','America/New_York','2026-12-29 15:29:40','2026-12-29 15:29:40');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

