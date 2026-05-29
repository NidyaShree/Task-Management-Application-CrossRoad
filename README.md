# ⚡ Real-Time Collaborative Kanban Board

A full-stack, real-time task management application designed for team collaboration. Built to demonstrate proficiency in relational database architecture, secure authentication, and WebSockets.

## ✨ Features

* **Real-Time Collaboration:** Powered by Socket.io, tasks moved or deleted by one user update instantly across all connected clients without refreshing.
* **Live Activity Feed:** A real-time audit log tracking who moved or deleted tasks, complete with a "Zen Mode" toggle to hide the feed for focused work.
* **Isolated Workspaces:** Users can generate unique 6-character Join Codes to create private office spaces for specific teams or projects.
* **Secure Authentication:** Full JWT (JSON Web Token) implementation with Bcrypt password hashing.
* **Instant Filtering:** Lightning-fast frontend search filtering to find tasks instantly without hitting the database.
* **Relational Database:** Robust PostgreSQL schema with cascading deletes and foreign key constraints linking Users, Workspaces, Tasks, and Activity Logs.

## 🛠️ Tech Stack

* **Frontend:** React.js, React Router
* **Backend:** Node.js, Express.js
* **Database:** PostgreSQL, `pg` (node-postgres)
* **Real-Time:** Socket.io
* **Security:** JWT, Bcrypt, CORS

## 🚀 Getting Started

### Prerequisites
Make sure you have Node.js and PostgreSQL installed on your machine.

### 1. Clone the repository
```bash
git clone [https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git](https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git)
cd YOUR_REPO_NAME