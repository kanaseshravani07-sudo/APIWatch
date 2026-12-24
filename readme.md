
# 🚀 APIWatch — API Monitoring & Reliability Platform

<p align="center">
  <strong>Monitor. Analyze. Detect. Maintain Reliability.</strong>
</p>

<p align="center">
  A real-time API monitoring platform that helps developers track endpoint health, analyze performance, validate API responses, and detect service failures.
</p>

<p align="center">
  <a href="https://api-watch-theta.vercel.app/">
    <img src="https://img.shields.io/badge/🌐_LIVE_DEMO-Visit_APIWatch-2563EB?style=for-the-badge" />
  </a>
  <a href="https://github.com/kanaseshravani07-sudo/APIWatch">
    <img src="https://img.shields.io/badge/GitHub-Source_Code-181717?style=for-the-badge&logo=github" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express.js-API-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Socket.IO-Realtime-010101?style=for-the-badge&logo=socketdotio&logoColor=white" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Active_Development-blue?style=flat-square" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
  <img src="https://img.shields.io/badge/API-REST-orange?style=flat-square" />
</p>

---

## 📌 Overview

**APIWatch** is a full-stack API monitoring and reliability platform built to help developers maintain healthy and reliable APIs.

It provides a centralized dashboard to monitor endpoints, validate responses, track performance, and identify service failures.

## ✨ Key Features

| Feature | Description |
|---|---|
| 🔐 Authentication | User registration, login and session management. |
| 🌐 Endpoint Management | Add, monitor, pause, resume and delete endpoints. |
| ⚡ API Monitoring | Automated and manual endpoint health checks. |
| 🧪 Synthetic API Testing | Validate HTTP status codes and JSON response values. |
| 📊 Performance Analytics | Track response times and API performance trends. |
| 🚨 Incident Management | Detect failures and track service incidents. |
| 🔔 Real-Time Notifications | Receive monitoring updates through Socket.IO. |
| 💾 Persistent Data | Store endpoints, monitoring results and notifications in MongoDB. |
| 🛡️ API Security | Input validation, URL validation and SSRF protection. |

## 🖥️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Real-Time Communication | Socket.IO |
| Authentication | JWT, bcryptjs |
| Data Visualization | Recharts |
| Validation & Security | Zod, Helmet, Express Rate Limit |
| Tools | Git, GitHub, VS Code, Postman |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[React Dashboard] <-->|REST API| B[Express Backend]
    A <-->|Socket.IO| B
    B <--> C[(MongoDB)]
    B --> D[Monitoring Engine]
    D --> E[External API Endpoints]
    E --> D
    D --> C
    B --> F[Incident Management]
    B --> G[Notifications]
    B --> H[Analytics]
```

## ⚙️ How It Works

1. Users register and log in to APIWatch.
2. API endpoints are added to their workspace.
3. The monitoring engine executes scheduled or manual checks.
4. HTTP responses and response times are recorded.
5. Synthetic tests validate expected status codes and JSON values.
6. Failed checks trigger incident detection.
7. Results and notifications are stored in MongoDB.
8. Socket.IO delivers real-time updates to the dashboard.

## 📁 Project Structure

```text
APIWatch/
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── server.js
│   ├── models.js
│   ├── routes.js
│   ├── endpoints.js
│   ├── middleware.js
│   ├── monitor.js
│   ├── security.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## 🚀 Run Locally

### Prerequisites

- Node.js and npm
- MongoDB
- Git

### 1. Clone the repository

```bash
git clone https://github.com/kanaseshravani07-sudo/APIWatch.git
cd APIWatch
```

### 2. Install dependencies

```bash
cd backend && npm install
```

Open another terminal:

```bash
cd frontend && npm install
```

### 3. Configure environment variables

Create `backend/.env`:

```env
PORT=5001
NODE_ENV=development

MONGODB_URI=mongodb://127.0.0.1:27017/apiwatch

FRONTEND_URL=http://localhost:5173

JWT_SECRET=your_secure_random_secret
```

### 4. Start the backend

```bash
cd backend
npm run dev
```

### 5. Start the frontend

```bash
cd frontend
npm run dev
```

### 6. Open APIWatch

```text
Frontend: http://localhost:5173
Backend:  http://localhost:5001
```

## 🧪 Synthetic API Testing

APIWatch supports response validation using:

- Expected HTTP status codes.
- JSON field paths.
- Expected JSON values.

Example:

| Configuration | Value |
|---|---|
| API URL | `https://jsonplaceholder.typicode.com/posts/1` |
| Method | `GET` |
| Expected Status | `200` |
| JSON Path | `userId` |
| Expected Value | `1` |

The platform evaluates the actual response against the configured assertions and records pass/fail results.

## 📊 Performance & Reliability

APIWatch provides visibility into:

- API availability and health status.
- Average response time.
- Monitoring history.
- Synthetic test results.
- Active incidents.
- Performance trends.

---

## 👩‍💻 Developer

**Shravani Kanase**

B.Tech Computer Technology | Software Engineering Intern | Developer

Built APIWatch to explore full-stack engineering, API reliability, backend architecture, real-time communication, and application security.

<p align="center">
  <a href="https://github.com/kanaseshravani07-sudo">
    <img src="https://img.shields.io/badge/GitHub-View_Profile-181717?style=for-the-badge&logo=github" />
  </a>
  <a href="https://api-watch-theta.vercel.app/">
    <img src="https://img.shields.io/badge/Live_Project-APIWatch-2563EB?style=for-the-badge&logo=vercel" />
  </a>
</p>

---

<p align="center">
  <strong>APIWatch — Monitor with Confidence. ⚡</strong>
</p>

<p align="center">
  <i>Built with curiosity, code, and a focus on reliability.</i>
</p>
