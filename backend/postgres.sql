-- =============================================================
-- BookMyCampus – Unified Database Schema
-- Merged from: schema.sql, bookings_schema.sql, timetable_schema.sql
-- Run this single file to set up the entire database from scratch.
-- =============================================================

-- ===================== IMPORTANT =====================
-- On shared hosting (e.g. InfinityFree), do NOT run CREATE DATABASE.
-- Instead, select your pre-created database in phpMyAdmin first,
-- then import this file via the "Import" tab.
-- =====================================================

-- ===================== USERS =====================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'student', 'faculty')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===================== RESOURCES =====================
CREATE TABLE IF NOT EXISTS resources (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type TEXT CHECK (type IN ('classroom', 'lab', 'auditorium', 'sport ground', 'workshop', 'meeting room')) NOT NULL,
    building VARCHAR(50) NOT NULL,
    floor_no VARCHAR(10) NOT NULL,
    room_no VARCHAR(20) NOT NULL,
    capacity INT,
    status TEXT CHECK (status IN ('available', 'occupied', 'maintenance')) DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===================== BOOKINGS =====================
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    user_role VARCHAR(20) NOT NULL,
    resource_id INT NOT NULL,
    resource_name VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    booking_date DATE NOT NULL,
    qr_code TEXT,
    purpose TEXT NOT NULL,
    location VARCHAR(200) NOT NULL,
    status TEXT CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
);

-- ===================== NOTIFICATIONS =====================
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL,
    message TEXT NOT NULL,
    type TEXT CHECK (type IN ('approval', 'rejection', 'reminder', 'info')) DEFAULT 'info',
    is_read BOOLEAN DEFAULT FALSE,
    target_role TEXT CHECK (target_role IN ('admin', 'student', 'faculty', 'all')) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ===================== TIMETABLE =====================

CREATE TABLE IF NOT EXISTS timetable (
    id SERIAL PRIMARY KEY,
    class_name VARCHAR(100) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    faculty VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    semester INT NOT NULL,
    resource_id INT NOT NULL,
    day TEXT CHECK (day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday')) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    type TEXT CHECK (type IN ('lecture', 'lab', 'practical')) NOT NULL DEFAULT 'lecture',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resource_id) REFERENCES resources(id) ON DELETE CASCADE
);


-- =============================================================
-- SEED DATA
-- =============================================================

-- ===================== SAMPLE RESOURCES =====================
CREATE UNIQUE INDEX IF NOT EXISTS users_email_ci ON users (lower(email));
CREATE INDEX IF NOT EXISTS bookings_slot ON bookings(resource_id,booking_date);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id);
