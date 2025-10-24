-- Basic schema for Easy Blood
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('donor','receiver','hospital','admin') NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS donors (
  id INT PRIMARY KEY,
  blood_group ENUM('O-','O+','A-','A+','B-','B+','AB-','AB+') NOT NULL,
  city VARCHAR(80),
  is_available TINYINT(1) DEFAULT 1,
  FOREIGN KEY (id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS hospitals (
  id INT PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  city VARCHAR(80),
  verified TINYINT(1) DEFAULT 0,
  FOREIGN KEY (id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS blood_stock (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hospital_id INT NOT NULL,
  blood_group ENUM('O-','O+','A-','A+','B-','B+','AB-','AB+') NOT NULL,
  units INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
);

CREATE TABLE IF NOT EXISTS requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  receiver_id INT NOT NULL,
  blood_group ENUM('O-','O+','A-','A+','B-','B+','AB-','AB+') NOT NULL,
  city VARCHAR(80),
  urgency ENUM('normal','urgent') DEFAULT 'normal',
  status ENUM('open','approved','declined','fulfilled') DEFAULT 'open',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (receiver_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT NOT NULL,
  hospital_id INT,
  donated_at DATE,
  type ENUM('whole','platelets','plasma') DEFAULT 'whole',
  FOREIGN KEY (donor_id) REFERENCES users(id),
  FOREIGN KEY (hospital_id) REFERENCES hospitals(id)
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  organizer_id INT NOT NULL,
  name VARCHAR(160) NOT NULL,
  city VARCHAR(80),
  event_date DATE,
  details TEXT,
  FOREIGN KEY (organizer_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS badges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  awarded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (donor_id) REFERENCES users(id)
);
