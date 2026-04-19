SET FOREIGN_KEY_CHECKS = 0;

-- Drop reverse order
DROP TABLE IF EXISTS discussion_replies;
DROP TABLE IF EXISTS discussions;
DROP TABLE IF EXISTS marks;
DROP TABLE IF EXISTS announcement_reads;
DROP TABLE IF EXISTS announcements;
DROP TABLE IF EXISTS event_participants;
DROP TABLE IF EXISTS event_reminders;
DROP TABLE IF EXISTS course_materials;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS submissions;
DROP TABLE IF EXISTS assignments;
DROP TABLE IF EXISTS course_plans;
DROP TABLE IF EXISTS course_events;
DROP TABLE IF EXISTS enrollment_requests;
DROP TABLE IF EXISTS enrollments;
DROP TABLE IF EXISTS course_assignments;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS users;

-- 1. Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'teacher', 'student') NOT NULL,
    department VARCHAR(255),
    contact_number VARCHAR(50),
    address TEXT,
    blood_group VARCHAR(10),
    student_id VARCHAR(100),
    year INT,
    duration VARCHAR(50),
    teacher_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Courses Table
CREATE TABLE courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    code VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Events Table
CREATE TABLE events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    category VARCHAR(50) DEFAULT 'General',
    event_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    target_audience ENUM('student', 'teacher', 'both', 'general') DEFAULT 'both',
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Course Assignments (Teachers mapping) - Optional keep for consistency
CREATE TABLE course_assignments (
    course_id INT,
    teacher_id INT,
    assigned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (course_id, teacher_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Enrollments (Student mapping)
CREATE TABLE enrollments (
    course_id INT,
    student_id INT,
    enrolled_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (course_id, student_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. Enrollment Requests
CREATE TABLE enrollment_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_id INT,
    course_id INT,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_by INT,
    review_date TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 7. Assignments
CREATE TABLE assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    deadline DATETIME NOT NULL,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. Submissions
CREATE TABLE submissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id INT,
    student_id INT,
    file_path VARCHAR(255) NOT NULL,
    submission_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('submitted', 'late') NOT NULL,
    marks DECIMAL(5,2),
    feedback TEXT,
    FOREIGN KEY (assignment_id) REFERENCES assignments(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. Attendance
CREATE TABLE attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT,
    student_id INT,
    date DATE NOT NULL,
    status ENUM('Present', 'Absent', 'Late') NOT NULL,
    marked_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY (course_id, student_id, date),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (marked_by) REFERENCES users(id) ON DELETE SET NULL
);

-- 10. Notifications
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('event', 'assignment', 'marks', 'announcement', 'reminder', 'enrollment', 'submission') NOT NULL,
    related_id INT,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 11. Course Materials
CREATE TABLE course_materials (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT,
    title VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    uploaded_by INT,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 12. University Announcements
CREATE TABLE announcements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_by INT,
    target_role ENUM('student', 'teacher', 'both') DEFAULT 'both',
    priority ENUM('normal', 'important', 'urgent') DEFAULT 'normal',
    expiry_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 13. Announcement Reads
CREATE TABLE announcement_reads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    announcement_id INT,
    user_id INT,
    read_status BOOLEAN DEFAULT FALSE,
    read_date TIMESTAMP,
    FOREIGN KEY (announcement_id) REFERENCES announcements(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 14. Event Reminders
CREATE TABLE event_reminders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT,
    user_id INT,
    reminder_date DATE NOT NULL,
    status ENUM('pending', 'sent') DEFAULT 'pending',
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 15. Event Participants (New)
CREATE TABLE event_participants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT,
    user_id INT,
    status ENUM('going', 'maybe', 'not_going') DEFAULT 'going',
    response_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY (event_id, user_id)
);


-- 16. Discussions
CREATE TABLE discussions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    user_id INT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


-- 17. Discussion Replies (New)
CREATE TABLE discussion_replies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    discussion_id INT NOT NULL,
    user_id INT NOT NULL,
    reply TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (discussion_id) REFERENCES discussions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);


-- 18. Marks
CREATE TABLE marks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    student_id INT NOT NULL,
    term_test DECIMAL(5,2) DEFAULT 0.00,
    final_term DECIMAL(5,2) DEFAULT 0.00,
    UNIQUE KEY(course_id, student_id),
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 19. Course Events
CREATE TABLE course_events (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT,
    event_name VARCHAR(255) NOT NULL,
    event_date DATE NOT NULL,
    event_time TIME,
    description TEXT,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- 20. Course Plans
CREATE TABLE course_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_id INT NOT NULL,
    start_date DATE,
    end_date DATE,
    syllabus TEXT,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
);

-- Sample Data Insertion (Passwords are 'password123')
INSERT INTO users (name, email, password, role, department, contact_number, address, blood_group, student_id, teacher_id, year, duration) VALUES 
('System Admin', 'admin@univ.edu', '$2b$10$drvu.5hu6WFoiF954Xs9e.13kqSkoZ0NQRg/3THGLPi0SBTaweVDW', 'admin', 'Administration', '555-0001', 'Admin Block A', 'O+', NULL, NULL, NULL, NULL),
('Prof. Alan Turing', 'john@teacher.univ.edu', '$2b$10$drvu.5hu6WFoiF954Xs9e.13kqSkoZ0NQRg/3THGLPi0SBTaweVDW', 'teacher', 'Computer Science', '555-0002', 'Staff Wing B', 'A-', NULL, 'T-1001', NULL, NULL),
('Grace Hopper', 'jane@student.univ.edu', '$2b$10$drvu.5hu6WFoiF954Xs9e.13kqSkoZ0NQRg/3THGLPi0SBTaweVDW', 'student', 'Computer Science', '555-0003', 'Student Dorm C', 'B+', 'S-2026', NULL, 1, '4 Years');


INSERT INTO courses (title, code, description) VALUES
('Introduction to React JS', 'CS301', 'Fundamentals of building React applications with hooks and router.'),
('Advanced Database Security', 'CS405', 'Securing MySQL and NoSQL models.');

INSERT INTO course_assignments (course_id, teacher_id) VALUES (1, 2);
INSERT INTO enrollments (course_id, student_id) VALUES (1, 3);

INSERT INTO events (title, event_date, start_time, end_time, target_audience, created_by, category) VALUES
('Fall Semester Registration Open', '2026-09-01', '08:00:00', '17:00:00', 'student', 1, 'Deadline'),
('General Faculty Meeting', '2026-09-05', '14:00:00', '15:30:00', 'teacher', 1, 'Meeting');

SET FOREIGN_KEY_CHECKS = 1;
