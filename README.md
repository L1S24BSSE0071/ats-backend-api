# Applicant Tracking System (ATS) REST API

A backend RESTful API for managing job postings, candidate applications, and recruitment workflows—built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)** as a semester project for **Web Application Development (PBD333)** at the University of Central Punjab.

## Tech Stack
- **Runtime & Framework:** Node.js, Express.js
- **Database & ODM:** MongoDB, Mongoose
- **Security & Auth:** bcrypt, JSON Web Tokens (JWT), HTTP-only Cookies (`cookie-parser`), Role-Based Access Control (RBAC)
- **Tools:** dotenv, nodemon, Postman, MongoDB Compass

## Features
- **Job Management (`/api/jobs`):** Full CRUD, newest-first pagination (`?page=1&limit=5`), case-insensitive `$regex` title search, multi-parameter filtering (`city`, `jobType`, `minSalary`, `isOpen`), city route lookup, and document counts.
- **Application Management (`/api/applications`):** Job existence and open-status checks, duplicate application prevention (`409 Conflict`), job-wise applicant listing, and status pipeline updates (`applied`, `shortlisted`, `rejected`).
- **Authentication & Security (`/api/auth`):** SaAlted password hashing with `bcrypt`, JWT authentication stored in `httpOnly` cookies, logout cookie clearing, and RBAC guards across `candidate`, `recruiter`, and `admin` roles with resource ownership verification.
- **Middleware & Error Handling:** Custom request-logging middleware, Mongoose schema validations, and standardized JSON responses (`{ success, data/message }`) with proper HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).

## Project Structure
```text
ats-backend-api/
├── .env.example
├── .gitignore
├── package.json
├── db.js
├── index.js
├── models/
│   ├── User.js
│   ├── Job.js
│   └── Application.js
├── middleware/
│   ├── logger.js
│   ├── auth.js
│   └── authorize.js
└── screenshots/