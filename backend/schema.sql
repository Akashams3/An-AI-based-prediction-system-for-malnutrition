-- NutriGuard AI MySQL 8.0 Database Schema (Group / District-Level Prediction)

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
  assigned_state VARCHAR(150) NULL,
  assigned_district VARCHAR(150) NULL,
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

CREATE TABLE IF NOT EXISTS districts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  district_code VARCHAR(24) NOT NULL UNIQUE,
  district_name VARCHAR(150) NOT NULL,
  state_name VARCHAR(150) NOT NULL,
  baseline_stunting_pct DECIMAL(6,2) NULL,
  baseline_wasting_pct DECIMAL(6,2) NULL,
  baseline_underweight_pct DECIMAL(6,2) NULL,
  latest_risk_status ENUM('Low Risk', 'Moderate Risk', 'High Risk') NOT NULL DEFAULT 'Low Risk',
  indicators_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_districts_state (state_name),
  INDEX idx_districts_risk (latest_risk_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS group_assessments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  assessment_code VARCHAR(24) NOT NULL UNIQUE,
  district_id INT NULL,
  submitted_by_user_id INT NULL,
  group_name VARCHAR(180) NOT NULL,
  state_name VARCHAR(150) NOT NULL,
  district_name VARCHAR(150) NOT NULL,
  assessment_date DATE NOT NULL,
  sample_households INT NULL,
  stunting_pct DECIMAL(6,2) NOT NULL,
  wasting_pct DECIMAL(6,2) NOT NULL,
  underweight_pct DECIMAL(6,2) NOT NULL,
  risk_status ENUM('Low Risk', 'Moderate Risk', 'High Risk') NOT NULL,
  model_version VARCHAR(80) NOT NULL DEFAULT 'Prediction_AI-NFHS5-v1',
  contributing_factors JSON NULL,
  explanation TEXT NULL,
  recommended_followup VARCHAR(200) NULL,
  input_indicators_json JSON NULL,
  notes TEXT NULL,
  admin_status ENUM('Pending', 'Received', 'Evaluated') NOT NULL DEFAULT 'Pending',
  admin_received_at DATETIME NULL,
  admin_evaluated_at DATETIME NULL,
  admin_review_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_group_assessments_date (assessment_date),
  INDEX idx_group_assessments_risk (risk_status),
  INDEX idx_group_assessments_user (submitted_by_user_id),
  CONSTRAINT fk_group_assess_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE SET NULL,
  CONSTRAINT fk_group_assess_user FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS early_warning_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_code VARCHAR(24) NOT NULL UNIQUE,
  group_assessment_id INT NULL,
  district_id INT NULL,
  group_name VARCHAR(180) NOT NULL,
  state_name VARCHAR(150) NULL,
  alert_date DATE NOT NULL,
  risk_category ENUM('Low Risk', 'Moderate Risk', 'High Risk') NOT NULL,
  reason TEXT NOT NULL,
  recommended_action TEXT NULL,
  status ENUM('Pending Review', 'Reviewed', 'Resolved') NOT NULL DEFAULT 'Pending Review',
  reviewed_by_user_id INT NULL,
  reviewed_at DATETIME NULL,
  review_notes TEXT NULL,
  coordinator_status ENUM('Pending', 'Received', 'Evaluated') NOT NULL DEFAULT 'Pending',
  coordinator_received_at DATETIME NULL,
  coordinator_evaluated_at DATETIME NULL,
  coordinator_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_alerts_status (status),
  INDEX idx_alerts_risk (risk_category),
  INDEX idx_alerts_date (alert_date),
  CONSTRAINT fk_alerts_group_assess FOREIGN KEY (group_assessment_id) REFERENCES group_assessments(id) ON DELETE CASCADE,
  CONSTRAINT fk_alerts_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE SET NULL,
  CONSTRAINT fk_alerts_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS nutrition_guidelines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  target_risk_level ENUM('All', 'Low Risk', 'Moderate Risk', 'High Risk') NOT NULL DEFAULT 'All',
  age_group_label VARCHAR(80) NOT NULL DEFAULT 'Under-5 Community',
  summary TEXT NOT NULL,
  indian_diet_examples TEXT NOT NULL,
  clinical_disclaimer TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS group_diet_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_assessment_id INT NOT NULL,
  group_name VARCHAR(180) NOT NULL,
  guideline_ids JSON NULL,
  protein_guidance TEXT NULL,
  micronutrient_guidance TEXT NULL,
  meal_frequency_guidance TEXT NULL,
  custom_notes TEXT NULL,
  created_by_user_id INT NULL,
  coordinator_status ENUM('Pending', 'Received', 'Evaluated') NOT NULL DEFAULT 'Pending',
  coordinator_received_at DATETIME NULL,
  coordinator_evaluated_at DATETIME NULL,
  coordinator_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_diet_plans_group (group_assessment_id),
  CONSTRAINT fk_diet_plans_group_assess FOREIGN KEY (group_assessment_id) REFERENCES group_assessments(id) ON DELETE CASCADE,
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
  group_assessment_id INT NOT NULL,
  specialist_id INT NULL,
  group_name VARCHAR(180) NOT NULL,
  priority ENUM('Routine', 'Priority', 'Urgent') NOT NULL DEFAULT 'Routine',
  reason TEXT NOT NULL,
  recommended_timeframe VARCHAR(120) NULL,
  status ENUM('Pending', 'Scheduled', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
  referred_by_user_id INT NULL,
  coordinator_status ENUM('Pending', 'Received', 'Evaluated') NOT NULL DEFAULT 'Pending',
  coordinator_received_at DATETIME NULL,
  coordinator_evaluated_at DATETIME NULL,
  coordinator_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_referrals_group (group_assessment_id),
  CONSTRAINT fk_referrals_group_assess FOREIGN KEY (group_assessment_id) REFERENCES group_assessments(id) ON DELETE CASCADE,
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
  total_groups_count INT NOT NULL DEFAULT 0,
  total_assessments_count INT NOT NULL DEFAULT 0,
  summary_json JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reports_user FOREIGN KEY (generated_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coordinator_notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  notification_code VARCHAR(24) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  target_state VARCHAR(120) NULL,
  target_district VARCHAR(120) NULL,
  priority ENUM('Normal', 'High', 'Urgent') NOT NULL DEFAULT 'Normal',
  status ENUM('Pending', 'Received', 'Evaluated', 'Reported') NOT NULL DEFAULT 'Pending',
  sent_by_user_id INT NULL,
  reported_by_user_id INT NULL,
  reported_assessment_code VARCHAR(24) NULL,
  coordinator_reply TEXT NULL,
  reported_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_target (target_state, target_district),
  CONSTRAINT fk_notif_sent_by FOREIGN KEY (sent_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_notif_reported_by FOREIGN KEY (reported_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
