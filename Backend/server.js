import express from 'express';
import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import cors from 'cors';
import jwt from 'jsonwebtoken';

import { createServer } from 'http';
import { Server } from 'socket.io';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// 🔥 WRAP EXPRESS IN HTTP SERVER
const httpServer = createServer(app);

// 🔥 INITIALIZE SOCKET.IO
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:5173", // Your React URL
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

app.use(cors());
app.use(express.json());

const { Pool } = pg;
const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
});

// ==========================================
// 🚀 AUTHENTICATION ROUTES
// ==========================================

app.post('/api/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const userCheck = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) return res.status(401).json({ error: 'User already exists' });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const newUser = await pool.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id, name, email',
      [name, email, hash]
    );

    const token = jwt.sign({ id: newUser.rows[0].user_id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, user: newUser.rows[0] });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ error: 'Server Error' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' });

    const validPassword = await bcrypt.compare(password, user.rows[0].password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Invalid email or password' });

    const token = jwt.sign({ id: user.rows[0].user_id }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token, user: { user_id: user.rows[0].user_id, name: user.rows[0].name, email: user.rows[0].email } });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// ==========================================
// 🏢 WORKSPACE ROUTES
// ==========================================

app.post('/api/workspaces', async (req, res) => {
  try {
    const { name, user_id } = req.body;
    const join_code = Math.random().toString(36).substring(2, 8).toUpperCase();

    await pool.query('BEGIN');
    
    const newWorkspace = await pool.query(
      'INSERT INTO workspaces (name, join_code, created_by) VALUES ($1, $2, $3::uuid) RETURNING *',
      [name, join_code, user_id]
    );

    const workspaceId = newWorkspace.rows[0].workspace_id;

    await pool.query(
      'INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ($1, $2::uuid, $3)',
      [workspaceId, user_id, 'admin']
    );

    await pool.query('COMMIT');
    res.json(newWorkspace.rows[0]);
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error("Workspace Error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/workspaces/join', async (req, res) => {
  try {
    const { join_code, user_id } = req.body;
    
    const workspace = await pool.query('SELECT workspace_id FROM workspaces WHERE join_code = $1', [join_code]);
    
    if (workspace.rows.length === 0) {
      return res.status(404).send('Workspace not found. Check the code and try again.');
    }

    const workspaceId = workspace.rows[0].workspace_id;

    await pool.query(
      'INSERT INTO workspace_members (workspace_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [workspaceId, user_id, 'member']
    );

    res.status(200).send('Successfully joined workspace');
  } catch (err) {
    console.error("Join Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 📝 TASK ROUTES (NOW WITH PUT AND DELETE)
// ==========================================

app.get('/api/tasks', async (req, res) => {
  try {
    const { search, workspace_id: join_code } = req.query; 
    
    let sqlQuery = `
      SELECT task_id AS id, title, description, due_date AS "dueDate", status 
      FROM tasks 
      WHERE workspace_id = (SELECT workspace_id FROM workspaces WHERE join_code = $1)
    `;
    let values = [join_code];

    if (search && search.trim() !== '') {
      sqlQuery += ' AND title ILIKE $2';
      values.push(`%${search}%`);
    }

    const matchingTasks = await pool.query(sqlQuery, values);
    res.json(matchingTasks.rows);
  } catch (err) {
    console.error("GET Tasks Error:", err);
    res.status(500).json({ error: 'Server Error' });
  }
});

app.post('/api/tasks', async (req, res) => {
  try {
    const { title, description, dueDate, workspace_id: join_code } = req.body;
    
    const newTask = await pool.query(
      `INSERT INTO tasks (title, description, due_date, status, workspace_id) 
       VALUES ($1, $2, $3, $4, (SELECT workspace_id FROM workspaces WHERE join_code = $5)) 
       RETURNING task_id AS id, title, description, due_date AS "dueDate", status`,
      [title, description, dueDate, 'todo', join_code]
    );
    
    res.json(newTask.rows[0]);
  } catch (err) {
    console.error("🚨 Task POST Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// 🔥 NEW: Update a task's status (Move)
app.put('/api/tasks/:id', async (req, res) => {
  try {
    const { status } = req.body;
    await pool.query('UPDATE tasks SET status = $1 WHERE task_id = $2', [status, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error("🚨 Task PUT Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// 🔥 NEW: Delete a task
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM tasks WHERE task_id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error("🚨 Task DELETE Error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 📜 ACTIVITY LOG ROUTES
// ==========================================
app.get('/api/logs', async (req, res) => {
  try {
    const { workspace_id: join_code } = req.query;
    
    const logs = await pool.query(`
      SELECT user_name, action, task_title, created_at 
      FROM activity_logs 
      WHERE workspace_id = (SELECT workspace_id FROM workspaces WHERE join_code = $1)
      ORDER BY created_at DESC 
      LIMIT 20
    `, [join_code]);

    res.json(logs.rows);
  } catch (err) {
    console.error("GET Logs Error:", err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// ==========================================
// 🔌 REAL-TIME WEBSOCKETS (Socket.io)
// ==========================================

io.on('connection', (socket) => {
  console.log('⚡ A user connected:', socket.id);

  socket.on('join-workspace', (workspaceId) => {
    socket.join(workspaceId);
  });

  socket.on('task-moved', async (data) => {
    socket.to(data.workspaceId).emit('task-updated-live', {
      taskId: data.taskId,
      newStatus: data.newStatus
    });

    try {
      const actionText = `moved to ${data.newStatus}`;
      const newLog = await pool.query(`
        INSERT INTO activity_logs (workspace_id, user_name, action, task_title)
        VALUES ((SELECT workspace_id FROM workspaces WHERE join_code = $1), $2, $3, $4)
        RETURNING user_name, action, task_title, created_at
      `, [data.workspaceId, data.userName, actionText, data.taskTitle]);

      io.in(data.workspaceId).emit('new-activity-log', newLog.rows[0]);
    } catch (err) {
      console.error("🚨 Failed to save activity log:", err);
    }
  });

  // 🔥 NEW: Listen for task deletions
  socket.on('task-deleted', async (data) => {
    socket.to(data.workspaceId).emit('task-removed-live', { taskId: data.taskId });

    try {
      const newLog = await pool.query(`
        INSERT INTO activity_logs (workspace_id, user_name, action, task_title)
        VALUES ((SELECT workspace_id FROM workspaces WHERE join_code = $1), $2, $3, $4)
        RETURNING user_name, action, task_title, created_at
      `, [data.workspaceId, data.userName, 'deleted', data.taskTitle]);

      io.in(data.workspaceId).emit('new-activity-log', newLog.rows[0]);
    } catch (err) {
      console.error("🚨 Failed to save delete log:", err);
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
  });
});

// 🔥 CRITICAL FIX: Use httpServer instead of app to listen!
httpServer.listen(PORT, () => console.log(`🚀 Server running with WebSockets on http://localhost:${PORT}`));