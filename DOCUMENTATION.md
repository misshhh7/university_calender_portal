# University Academic Calendar and Schedule Management System

## Table of Contents
1. Introduction
2. Tech Stack Setup
3. Use Case Diagram (Textual)
4. Sequence Diagram (Textual)
5. ER Diagram Setup
6. API Design
7. Conclusion

---

## 1. Introduction
The objective of this full-stack portal is to coordinate complex academic tasks bridging Admin oversite, Teacher schedules, and Student progress. The platform centralizes events, course workflows, interactive messages, and performance markings into a dynamic responsive React interface connected securely to an Express SQL backend.

## 2. Tech Stack Setup
- **Frontend**: React.js, React Router, Bootstrap 5, Axios, React Calendar.
- **Backend**: Node.js, Express.js.
- **Database**: MySQL relational database holding 9 integrated tables.
- **Security**: JWT logic mapping tokens inside `localStorage`. bcrypt hashing for DB encryptions.

## 3. Use Case Diagram (Textual Representation)
**Admin:** 
- Login -> Manage Global Calendar -> Create New Academic Events -> Create New Courses -> Assign Courses to precise Teachers -> Update Contact Profile.
**Teacher:**
- Login -> View "My Courses" -> Submit Course Plans (Syllabus) -> Insert Class Events -> Post to Course Discussion -> Upload Student Marks -> Update Role Profile.
**Student:**
- Login -> View "Available Courses" -> Enroll in Class -> View "My Courses" -> Check Upcoming Term Deadlines/Exams -> See Final Grades -> Update Role Profile.

## 4. Sequence Diagram: Teacher Posting Marks
1. **Teacher Client** triggers Axios `POST` request to `/api/courses/:id/marks` with `{term_test, final_term, student_id}`.
2. **Express Router** hits `authenticateToken()` extracting JWT token payload (confirming ID).
3. **Express Router** hits `authorizeRole('teacher')` allowing endpoint proceed.
4. **MySQL Database** receives `INSERT ... ON DUPLICATE KEY UPDATE` query locking Marks relational parameters.
5. **Express Response** returns `200 OK` Status.
6. **Teacher Client React Component** invokes `fetchMarks()` rendering latest integers dynamically updating UI table.

## 5. ER Diagram Relationships
* `users` acts as fundamental identity anchor.
* **1-to-N** `users.id` -> `events.created_by`
* **N-to-M** `course_assignments` associates `users (teacher)` with `courses`.
* **N-to-M** `enrollments` associates `users (student)` with `courses`.
* **1-to-1** `courses.id` -> `course_plans.course_id` (1 syllabus structure per class).
* **1-to-N** `courses.id` -> `course_events`, `discussions`, `marks`.
* **1-to-N** `users.id` -> `discussions.posted_by` identifying message origin.

## 6. API Framework Design
| Prefix | Method | Endpoint | Description |
|---|---|---|---|
| `/auth` | POST | `/login` | Extracts JWT token matching DB encryptions. |
| `/auth` | POST | `/register` | Injects users matching specified ENUM rules. |
| `/users` | GET, PUT | `/profile` | Extends blood group, numeric tracking, role IDs via relational mappings. |
| `/events` | GET, POST | `/` | Handles generic events targeting `student`, `teacher` or `both`. |
| `/courses`| GET, POST | `/` | Fetches active lists avoiding already `enrolled` subsets dynamically. |
| `/courses`| GET | `/my_courses` | Triggers respective table `JOIN` dependent on caller's Role payload. |
| `/courses`| POST | `/:id/enroll` | Updates relational `enrollment` table. |
| `/courses`| POST | `/:id/plan`, `/events`, `/discussions`, `/marks` | Sub-routing for Teacher/Student class management endpoints. |

## 7. Conclusion
The University portal utilizes secure MVC node designs feeding stateful React frontends producing fluid responsive layouts seamlessly serving core educational administration needs simultaneously across 3 interconnected domains without collision issues effectively proving advanced API integration abilities.
