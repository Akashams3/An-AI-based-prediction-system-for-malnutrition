-- NutriGuard AI MySQL 8.0 Database Schema
-- Complete relational schema (AI inference fields are persisted here and populated once AI is configured)

CREATE DATABASE IF NOT EXISTS nutriguard_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nutriguard_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_code VARCHAR(24) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('parent', 'admin') NOT NULL DEFAULT 'parent',
  title VARCHAR(120) NULL,
  facility VARCHAR(180) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_preferences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  high_risk_alerts TINYINT(1) NOT NULL DEFAULT 1,
  moderate_risk_followup TINYINT(1) NOT NULL DEFAULT 1,
  daily_summary_digest TINYINT(1) NOT NULL DEFAULT 0,
  compact_tables TINYINT(1) NOT NULL DEFAULT 0,
  records_per_page INT NOT NULL DEFAULT 10,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_prefs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS revoked_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  jti VARCHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_revoked_expires (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS children (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_code VARCHAR(24) NOT NULL UNIQUE,
  parent_id INT NULL,
  registered_by_user_id INT NULL,
  full_name VARCHAR(150) NOT NULL,
  date_of_birth DATE NULL,
  age_months INT NULL,
  gender ENUM('Male', 'Female', 'Other') NOT NULL,
  guardian_name VARCHAR(150) NULL,
  guardian_phone VARCHAR(30) NULL,
  region_or_ward VARCHAR(120) NULL,
  photo_path VARCHAR(255) NULL,
  latest_height_cm DECIMAL(6,2) NULL,
  latest_weight_kg DECIMAL(6,2) NULL,
  latest_muac_cm DECIMAL(5,2) NULL,
  latest_risk_status ENUM('Pending AI', 'Low Risk', 'Moderate Risk', 'High Risk') NOT NULL DEFAULT 'Pending AI',
  latest_assessment_date DATE NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_children_parent (parent_id),
  INDEX idx_children_risk (latest_risk_status),
  CONSTRAINT fk_children_parent FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_children_registered_by FOREIGN KEY (registered_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_code VARCHAR(24) NOT NULL UNIQUE,
  child_id INT NOT NULL,
  submitted_by_user_id INT NULL,
  assessment_date DATE NOT NULL,
  age_months_at_assessment INT NULL,
  height_cm DECIMAL(6,2) NOT NULL,
  weight_kg DECIMAL(6,2) NOT NULL,
  muac_cm DECIMAL(5,2) NULL,
  caregiver_notes TEXT NULL,
  photo_path VARCHAR(255) NULL,
  ai_status ENUM('pending_ai', 'completed', 'failed') NOT NULL DEFAULT 'pending_ai',
  risk_status ENUM('Pending AI', 'Low Risk', 'Moderate Risk', 'High Risk') NOT NULL DEFAULT 'Pending AI',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_assessments_child (child_id),
  INDEX idx_assessments_date (assessment_date),
  INDEX idx_assessments_ai_status (ai_status),
  CONSTRAINT fk_assessments_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_assessments_user FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS risk_predictions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_id INT NOT NULL UNIQUE,
  child_id INT NOT NULL,
  wfa_z_score DECIMAL(6,3) NULL,
  hfa_z_score DECIMAL(6,3) NULL,
  wfh_z_score DECIMAL(6,3) NULL,
  baz_z_score DECIMAL(6,3) NULL,
  wfa_status VARCHAR(80) NULL,
  hfa_status VARCHAR(80) NULL,
  wfh_status VARCHAR(80) NULL,
  baz_status VARCHAR(80) NULL,
  predicted_risk_category ENUM('Low Risk', 'Moderate Risk', 'High Risk') NULL,
  confidence_score DECIMAL(5,4) NULL,
  contributing_factors JSON NULL,
  explanation TEXT NULL,
  recommended_followup_window VARCHAR(120) NULL,
  model_version VARCHAR(60) NULL,
  raw_ai_payload JSON NULL,
  predicted_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_predictions_child (child_id),
  CONSTRAINT fk_predictions_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE CASCADE,
  CONSTRAINT fk_predictions_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS early_warning_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_code VARCHAR(24) NOT NULL UNIQUE,
  child_id INT NOT NULL,
  assessment_id INT NULL,
  alert_date DATE NOT NULL,
  risk_category ENUM('Low Risk', 'Moderate Risk', 'High Risk') NOT NULL,
  reason TEXT NOT NULL,
  recommended_action TEXT NULL,
  status ENUM('Pending Review', 'Reviewed', 'Resolved') NOT NULL DEFAULT 'Pending Review',
  reviewed_by_user_id INT NULL,
  reviewed_at DATETIME NULL,
  review_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_alerts_status (status),
  INDEX idx_alerts_risk (risk_category),
  INDEX idx_alerts_date (alert_date),
  CONSTRAINT fk_alerts_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_alerts_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE SET NULL,
  CONSTRAINT fk_alerts_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS nutrition_guidelines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  target_risk_level ENUM('All', 'Low Risk', 'Moderate Risk', 'High Risk') NOT NULL DEFAULT 'All',
  age_group_label VARCHAR(80) NOT NULL DEFAULT 'All Ages',
  summary TEXT NOT NULL,
  indian_diet_examples TEXT NOT NULL,
  clinical_disclaimer TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS child_diet_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  assessment_id INT NULL,
  source ENUM('ai', 'clinician') NOT NULL DEFAULT 'clinician',
  protein_guidance TEXT NULL,
  micronutrient_guidance TEXT NULL,
  meal_frequency_guidance TEXT NULL,
  custom_notes TEXT NULL,
  created_by_user_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_diet_plans_child (child_id),
  CONSTRAINT fk_diet_plans_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_diet_plans_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE SET NULL,
  CONSTRAINT fk_diet_plans_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS specialists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  specialty VARCHAR(120) NOT NULL,
  facility_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(191) NULL,
  address VARCHAR(255) NULL,
  availability VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS specialist_referrals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  referral_code VARCHAR(24) NOT NULL UNIQUE,
  child_id INT NOT NULL,
  assessment_id INT NULL,
  specialist_id INT NULL,
  priority ENUM('Routine', 'Priority', 'Urgent') NOT NULL DEFAULT 'Routine',
  reason TEXT NOT NULL,
  recommended_timeframe VARCHAR(120) NULL,
  status ENUM('Pending', 'Scheduled', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  referred_by_user_id INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_referrals_child (child_id),
  CONSTRAINT fk_referrals_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_referrals_assessment FOREIGN KEY (assessment_id) REFERENCES assessments(id) ON DELETE SET NULL,
  CONSTRAINT fk_referrals_specialist FOREIGN KEY (specialist_id) REFERENCES specialists(id) ON DELETE SET NULL,
  CONSTRAINT fk_referrals_user FOREIGN KEY (referred_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS portal_config (
  config_key VARCHAR(80) PRIMARY KEY,
  config_value TEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS generated_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_code VARCHAR(24) NOT NULL UNIQUE,
  generated_by_user_id INT NULL,
  title VARCHAR(180) NOT NULL,
  filter_risk_status VARCHAR(40) NULL,
  date_from DATE NULL,
  date_to DATE NULL,
  total_children_count INT NOT NULL DEFAULT 0,
  total_assessments_count INT NOT NULL DEFAULT 0,
  summary_json JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reports_user FOREIGN KEY (generated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
