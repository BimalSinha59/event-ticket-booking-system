# EventHub — Event Ticket Booking System (TDD Kata)

A full-stack **Event Ticket Booking System** built with **Node.js, Express, SQLite, React, and Tailwind CSS**, following Test-Driven Development (TDD) and clean coding practices.

---

## Features

### Backend RESTful API
- **JWT Authentication & RBAC**: Register, login, and role-based access control (`user` and `admin`).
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

## Local Setup & Running the Project

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm** (v9+ recommended)

### 1. Start the Backend API
```bash
cd backend
npm install
npm start
```
The backend will start on `http://localhost:5000` and automatically create `database.sqlite` with sample events and a demo admin account (`admin@eventhub.com` / `admin123`).

### 2. Run the Backend Test Suite (TDD)
```bash
cd backend
npm test
```

### 3. Start the Frontend Application
Open a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Test Report
Run `npm test` inside `backend/` to view the full Jest + Supertest report and coverage summary. The test suite covers:
- User registration, duplicate email rejection, login, and JWT protection.
- Admin-only event creation, update, deletion, seat additions, and unique `event_code` enforcement.
- Upcoming events listing and multi-parameter search filtering.
- Ticket booking validation, past-event rejection, atomic seat decrement, owner-only cancellation, seat restoration, and double-cancellation prevention.

---

## Screenshots
*(Add screenshots of your Login page, Upcoming Events dashboard, Booking modal, My Bookings page, and Admin controls here before submitting.)*

---

## My AI Usage
- **AI Tools Used**: Google Gemini.
- **How I Used AI**: I used Gemini to scaffold the Express + SQLite backend structure, generate the initial Jest/Supertest TDD test cases for business rules, and build the responsive React + Tailwind CSS frontend components. I then reviewed, tested, and verified all endpoints, edge cases, and UI flows locally.
- **Reflection**: Using AI accelerated boilerplate setup and helped me quickly structure comprehensive edge-case tests (such as double cancellation, past-event booking rejection, and atomic seat updates), allowing me to focus on verifying business logic and user experience.
