# 🚀 APIWatch — API Monitoring & Reliability Platform

<p align="center">
  <strong>Monitor. Analyze. Detect. Maintain Reliability.</strong>
</p>

<p align="center">
  A real-time API monitoring platform designed to track endpoint availability, measure performance, detect incidents, and help developers maintain reliable applications.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/Redis-Queue%20%26%20Cache-DC382D?style=for-the-badge&logo=redis&logoColor=white" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Active%20Development-blue?style=flat-square" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" />
  <img src="https://img.shields.io/badge/API-REST-orange?style=flat-square&logo=swagger" />
</p>

---

## 📌 Overview

Modern applications depend on APIs to communicate, exchange data, and deliver services. Even a small API failure can affect application availability and user experience.

**APIWatch** addresses this challenge by providing a centralized monitoring dashboard that continuously checks registered API endpoints and presents meaningful performance and reliability insights.

The platform enables developers to:

- Monitor multiple API endpoints.
- Track response times and availability.
- Identify failed requests and service interruptions.
- Detect and manage incidents.
- Analyze API performance using latency percentiles.
- Receive real-time monitoring notifications.
- Access documented REST APIs through Swagger UI.

## ✨ Key Features

| Feature | Description |
|---|---|
| 🔐 Authentication | Secure registration, login, and session management. |
| 🌐 Endpoint Management | Register, update, pause, resume, and delete monitored APIs. |
| ⚡ Automated Monitoring | Schedule recurring API health checks using BullMQ and Redis. |
| 📊 Performance Analytics | Analyze response times using average, P50, P95, and P99 metrics. |
| 🚨 Incident Management | Detect failures and track incident resolution. |
| 🔔 Real-Time Notifications | Receive monitoring updates through Socket.IO. |
| 💾 Persistent Notifications | Store notification history in MongoDB. |
| 📈 Monitoring Dashboard | View endpoint health, monitoring history, and performance trends. |
| 📚 API Documentation | Explore API operations through Swagger UI. |
| 🛡️ URL Validation | Apply public URL validation to reduce SSRF risks. |

## 🖥️ Technology Stack

### Frontend
- React.js
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React
- Socket.IO Client

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Redis
- BullMQ
- Socket.IO
- JWT Authentication
- bcryptjs
- Zod Validation
- Helmet
- Express Rate Limit
- Swagger / OpenAPI

### Development Tools
- Visual Studio Code
- Git & GitHub
- Postman / Thunder Client
- MongoDB Shell
- Redis CLI

## 🏗️ System Architecture

APIWatch follows a client-server architecture with independent background monitoring workers.

```mermaid
flowchart TD
    A[React Dashboard] -->|REST API| B[Express Backend]
    A <-->|WebSocket| B
    B --> C[(MongoDB)]
    B --> D[(Redis)]
    D --> E[BullMQ Scheduler]
    E --> F[Monitoring Worker]
    F --> G[External API Endpoints]
    F --> C
    F --> D
    D --> H[Redis Pub/Sub]
    H --> B
    B -->|Real-Time Events| A
```

### How It Works

1. Users authenticate and register API endpoints.
2. Endpoint configurations are stored in MongoDB.
3. BullMQ schedules recurring monitoring jobs through Redis.
4. Background workers execute HTTP health checks.
5. Monitoring results are stored in MongoDB.
6. Failed checks trigger incident creation or updates.
7. Redis Pub/Sub communicates monitoring events to the backend.
8. Socket.IO delivers real-time updates to the dashboard.
9. Notifications and analytics provide visibility into API reliability.

## 📁 Project Structure

```text
APIWatch/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── index.html
│
├── backend/
│   ├── server.js
│   ├── config.js
│   ├── models.js
│   ├── routes.js
│   ├── endpoints.js
│   ├── middleware.js
│   ├── monitor.js
│   ├── worker.js
│   ├── queue.js
│   ├── security.js
│   └── package.json
│
├── .gitignore
└── README.md
```

*Note: The structure above describes the main project organization. Additional files may exist in the actual implementation.*

## ⚙️ Getting Started

Follow these instructions to run APIWatch locally.

### Prerequisites

Install the following:

- Node.js and npm
- MongoDB Community Server
- Redis
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/kanaseshravani07-sudo/APIWatch.git

cd APIWatch
```

### 2. Install Frontend Dependencies

```bash
cd frontend
npm install
```

### 3. Install Backend Dependencies

Open another terminal:

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

```env
PORT=5001
NODE_ENV=development

MONGODB_URI=mongodb://127.0.0.1:27017/apiwatch

FRONTEND_URL=http://localhost:5173

JWT_SECRET=your_secure_random_secret
```

Use a strong, randomly generated JWT secret. Never commit your actual `.env` file.

### 5. Start MongoDB and Redis

Ensure both services are running.

For macOS with Homebrew:

```bash
brew services start mongodb-community
brew services start redis
```

### 6. Start the Backend

```bash
cd backend
npm run dev
```

### 7. Start the Background Worker

Open another terminal:

```bash
cd backend
npm run worker
```

### 8. Start the Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

### 9. Open the Application

```text
http://localhost:5173
```

Backend API:

```text
http://localhost:5001
```

Swagger Documentation:

```text
http://localhost:5001/api-docs
```

## 📚 API Documentation

APIWatch provides RESTful API operations for authentication, endpoint management, monitoring, incidents, and notifications.

| Module | Operations |
|---|---|
| Authentication | Register, Login, Get Session, Logout |
| Endpoints | Create, List, Retrieve, Update, Delete |
| Monitoring | Manual Check, Monitoring History |
| Incidents | Retrieve Incident History |
| Notifications | Retrieve, Mark as Read, Clear All |

Explore the interactive API documentation:

**Swagger UI:** `http://localhost:5001/api-docs`

## 📊 Performance Analytics

APIWatch provides performance metrics to help developers