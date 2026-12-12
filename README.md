# EventHub — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Node.js, Express, PostgreSQL (Neon), React, and Tailwind CSS**, following Test-Driven Development (TDD) and clean coding practices.

---

## Features

### Backend RESTful API
- **JWT Authentication & RBAC**: Register, login, and role-based access control (`user` and `admin`).
- **PostgreSQL Database (Neon)**: Persistent relational storage with automatic schema initialization for `users`, `events`, and `bookings`.
- **Event Management (Admin)**: Create, update, delete events, and add seats (`POST /api/events/:id/add-seats`). Enforces unique `event_code`.
- **Event Discovery**: List all upcoming events (`GET /api/events`) and search/filter by name, venue, category, date range, and price range (`GET /api/events/search`).
- **Ticket Booking & Cancellation**:
  - Validates whole-number ticket counts (`>= 1` and `<= seats_available`).
  - Rejects bookings for past events.
  - Atomically decrements seats and stores total price at booking time.
  - Allows only the booking owner to cancel before the event starts, returning seats and preventing double cancellations.

### Frontend SPA (React + Tailwind CSS)
- Responsive authentication screen (Login & Register with role selection).
- Upcoming Events dashboard with live search and multi-criteria filtering.
- Interactive Ticket Booking modal with real-time total price calculation (automatically disabled for sold-out or past events).
- **My Bookings** page with booking status badges and one-click cancellation.
- **Admin Controls** to create, edit, delete events, and add seats.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user (`user` or `admin`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/events` | Protected | List all upcoming events |
| `GET` | `/api/events/search` | Protected | Search/filter by name, venue, category, date range, or price range |
| `POST` | `/api/events` | Admin | Create a new event (unique `event_code`) |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats to an event (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) |
| `GET` | `/api/bookings/me` | Protected | View logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel own booking before event starts |

---

## Local Setup & Running the Project

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm** (v9+ recommended)
- A **PostgreSQL** database (e.g., [Neon](https://neon.tech) or local PostgreSQL)

### 1. Configure Environment Variables
Create a `.env` file inside `backend/`:
```env
PORT=5000
JWT_SECRET=super_secret_jwt_key_change_in_production
DATABASE_URL=postgresql://<username>:<password>@<host>/<database>?sslmode=require
```

### 2. Start the Backend API
```bash
cd backend
npm install
npm start
```
The backend starts on `http://localhost:5000`, initializes the PostgreSQL tables, and seeds sample upcoming events along with a demo admin account (`admin@eventhub.com` / `admin123`).

### 3. Run the Backend Test Suite (TDD)
```bash
cd backend
npm test
```

### 4. Start the Frontend Application
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Test Report

All **19/19** integration and business-rule tests pass against the PostgreSQL (Neon) database using **Jest** and **Supertest**:

```text
PASS  tests/api.test.js (7.68 s)
  Auth API
    √ POST /api/auth/register - registers an admin user
    √ POST /api/auth/register - registers regular users
    √ POST /api/auth/register - rejects duplicate email
    √ POST /api/auth/login - logs in with valid credentials
    √ POST /api/auth/login - rejects invalid password
    √ Protected routes reject unauthenticated requests
  Events API & Admin Authorization
    √ POST /api/events - regular user cannot create an event (403)
    √ POST /api/events - admin creates an event
    √ POST /api/events - rejects duplicate event_code
    √ GET /api/events - returns only upcoming events
    √ GET /api/events/search - filters by name, venue, category, price range
    √ PUT /api/events/:id - admin updates event & rejects duplicate code
    √ POST /api/events/:id/add-seats - admin adds seats, regular user rejected
  Bookings API & Business Rules
    √ Rejects invalid ticket counts (0, -2, 1.5, > seats_available) without changing seats
    √ Rejects booking for a past event
    √ Successfully books tickets, decrements seats, and records total price
    √ GET /api/bookings/me - returns logged-in user bookings
    √ POST /api/bookings/:id/cancel - rejects cancellation by another user (403)
    √ POST /api/bookings/:id/cancel - owner cancels booking, returns seats, rejects double cancel

Test Suites: 1 passed, 1 total
Tests:       19 passed, 19 total
Coverage:    82.79% Statements | 72.41% Branches | 93.33% Functions | 82.73% Lines
```

---

## Screenshots

### 1. Authentication (Login & Registration)
*Role-based authentication supporting both Standard Users and Admins.*

<p align="center">
  <img width="380" alt="EventHub Login Page" src="https://github.com/user-attachments/assets/3474bef1-305b-406f-b467-bae3aceecaa8" />
</p>

---

### 2. Upcoming Events Dashboard & Filtering
*Browse upcoming events and filter live by name, venue, category, and price range.*

<p align="center">
  <img width="100%" alt="Upcoming Events Dashboard" src="https://github.com/user-attachments/assets/d259030e-0222-46a7-ad5f-2b754327f384" />
</p>

---

### 3. My Bookings & Cancellation
*Track confirmed/cancelled reservations and cancel upcoming bookings to restore available seats.*

<p align="center">
  <img width="100%" alt="My Bookings Page" src="https://github.com/user-attachments/assets/70d93c37-0d2d-4ede-a34b-eacf492f8f00" />
</p>

---

### 4. Admin Controls — Create & Manage Events
*Admin-only modal to add new events, edit details, delete events, and add seats.*

<p align="center">
  <img width="100%" alt="Admin Create New Event Modal" src="https://github.com/user-attachments/assets/6183451d-fdad-4842-ae77-2bc876e6180e" />
</p>

---

## My AI Usage
- **AI Tools Used**: Google Gemini.
- **How I Used AI**: I used Gemini to scaffold the Express backend structure, migrate the database layer to PostgreSQL (Neon) with `pg`, generate the Jest/Supertest TDD test suite covering all business rules, and build the responsive React + Tailwind CSS frontend components. I then configured Neon locally, ran the full test suite, and verified all user and admin flows end-to-end.
- **Reflection**: Using AI accelerated initial scaffolding and helped me cover edge cases thoroughly (such as double cancellation, past-event booking rejection, unique event codes, and atomic seat decrements), allowing me to focus on database integration, testing, and UI verification.
