// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AddTaskModal from '../components/add'; 
import FilterBar from '../components/FilterBar';
import { io } from 'socket.io-client';
import './Dashboard.css';

const socket = io('http://localhost:5000');

const Dashboard = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [logs, setLogs] = useState([]);
  
  // 🔥 NEW: State to control if the sidebar is visible (Zen Mode)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const currentUser = JSON.parse(localStorage.getItem('user')) || { name: 'Anonymous' };

  // ==========================================
  // 🌐 FETCH TASKS & LOGS
  // ==========================================
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!projectId) return;

        const taskResponse = await fetch(`http://localhost:5000/api/tasks?workspace_id=${projectId}`);
        if (taskResponse.ok) {
          const taskData = await taskResponse.json();
          setTasks(Array.isArray(taskData) ? taskData : []); 
        }

        const logsResponse = await fetch(`http://localhost:5000/api/logs?workspace_id=${projectId}`);
        if (logsResponse.ok) {
          const logsData = await logsResponse.json();
          setLogs(Array.isArray(logsData) ? logsData : []);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, [projectId]); 

  // ==========================================
  // 🔌 LIVE SOCKET CONNECTION
  // ==========================================
  useEffect(() => {
    if (!projectId) return;

    socket.emit('join-workspace', projectId);

    socket.on('task-updated-live', (data) => {
      setTasks(prevTasks => 
        prevTasks.map(t => t.id === data.taskId ? { ...t, status: data.newStatus } : t)
      );
    });

    socket.on('new-activity-log', (newLog) => {
      setLogs(prevLogs => [newLog, ...prevLogs]);
    });

    // Listen for a teammate deleting a task
    socket.on('task-removed-live', (data) => {
      setTasks(prevTasks => prevTasks.filter(t => t.id !== data.taskId));
    });

    return () => {
      socket.off('task-updated-live');
      socket.off('new-activity-log');
      socket.off('task-removed-live');
    };
  }, [projectId]);

  // ==========================================
  // ⚡ INSTANT FRONTEND FILTER
  // ==========================================
  const filteredTasks = tasks.filter(task => 
    task.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // ==========================================
  // 🛠️ CRUD OPERATIONS (NOW FULLY CONNECTED)
  // ==========================================
  const handleSaveNewTask = async (incomingTaskData) => {
    try {
      const taskWithProject = { ...incomingTaskData, workspace_id: projectId };

      const response = await fetch('http://localhost:5000/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskWithProject)
      });
      
      if (!response.ok) throw new Error("Database rejected the task");
      
      const savedTask = await response.json();
      setTasks(prevTasks => [...prevTasks, savedTask]);
      setIsModalOpen(false); 
    } catch (error) {
      console.error("Save Error:", error);
      alert(`Backend Error: ${error.message}`);
    }
  };

  const handleMoveTask = async (taskId, newStatus) => {
    const taskToMove = tasks.find(t => t.id === taskId);

    // 1. Instantly update screen
    setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));

    // 2. Broadcast to WebSockets & Activity Feed
    socket.emit('task-moved', {
      taskId: taskId,
      newStatus: newStatus,
      workspaceId: projectId,
      userName: currentUser.name,
      taskTitle: taskToMove?.title || 'A task'
    });

    // 3. PERMANENTLY SAVE MOVE TO DATABASE
    try {
      const res = await fetch(`http://localhost:5000/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error("Server rejected the move update.");
    } catch (error) {
      console.error("Database Save Error:", error);
      alert("Failed to save move to database! Check server logs.");
    }
  };

  const handleDeleteTask = async (taskId) => {
    const taskToDelete = tasks.find(t => t.id === taskId);

    // 1. Instantly remove from screen
    setTasks(tasks.filter(t => t.id !== taskId));

    // 2. Broadcast the deletion to the Activity Feed
    socket.emit('task-deleted', {
      taskId: taskId,
      workspaceId: projectId,
      userName: currentUser.name,
      taskTitle: taskToDelete?.title || 'A task'
    });

    // 3. PERMANENTLY DELETE FROM DATABASE
    try {
      const res = await fetch(`http://localhost:5000/api/tasks/${taskId}`, { 
        method: 'DELETE' 
      });
      if (!res.ok) throw new Error("Server rejected the deletion.");
    } catch (error) {
      console.error("Database Delete Error:", error);
      alert("Failed to delete task from database! Check server logs.");
    }
  };

  // ==========================================
  // 🎨 RENDER HELPERS
  // ==========================================
  const formatReadableDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  
  const formatReadableTime = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const renderColumn = (status, title) => {
    const columnTasks = filteredTasks.filter(t => t.status === status);

    return (
      <div className="kanban-column">
        <h3 className="column-title">{title} ({columnTasks.length})</h3>
        {columnTasks.map(task => (
          <div key={task.id} className="task-card">
            <h4 className="task-title">{task.title}</h4>
            {task.description && <p className="task-desc">{task.description}</p>}
            
            {task.dueDate && (
              <div className="task-datetime">
                <span>📅 {formatReadableDate(task.dueDate)}</span>
                <span>⏰ {formatReadableTime(task.dueDate)}</span>
              </div>
            )}
            
            <div className="card-actions">
              {status === 'todo' && (
                <button className="move-btn" onClick={() => handleMoveTask(task.id, 'in-progress')}>
                  Start ➡️
                </button>
              )}
              {status === 'in-progress' && (
                <button className="move-btn" onClick={() => handleMoveTask(task.id, 'done')}>
                  Finish ✅
                </button>
              )}
              <button className="delete-btn" onClick={() => handleDeleteTask(task.id)}>
                Delete 🗑️
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>Office: {projectId}</h1>
          <button onClick={() => navigate('/onboarding')} className="back-btn">
            ⬅️ Back
          </button>
        </div>
        <div className="header-actions">
          <FilterBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
          
          {/* 🔥 NEW: Zen Mode Toggle Button */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
            style={{ 
              padding: '8px 16px', 
              borderRadius: '8px', 
              border: '1px solid #f5bfd0', 
              background: 'white', 
              cursor: 'pointer', 
              color: '#a11d4f', 
              fontWeight: 'bold',
              transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.target.style.background = '#fffafb'}
            onMouseOut={(e) => e.target.style.background = 'white'}
          >
            {isSidebarOpen ? '🔕 Hide Feed' : '🔔 Show Feed'}
          </button>

          <button onClick={() => setIsModalOpen(true)} className="add-btn">
            + New Task
          </button>
        </div>
      </div>
      
      {/* 🔥 ADDED transition for smooth sliding */}
      <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', transition: 'all 0.3s ease' }}>
        
        {/* 🔥 DYNAMIC FLEX: Takes 3 parts if sidebar open, 1 part (full width) if closed */}
        <div className="kanban-board" style={{ flex: isSidebarOpen ? 3 : 1, display: 'flex', gap: '20px', transition: 'all 0.3s ease' }}>
          {renderColumn('todo', 'To Do')}
          {renderColumn('in-progress', 'In Progress')}
          {renderColumn('done', 'Done')}
        </div>

        {/* 🔥 CONDITIONAL RENDER: Sidebar only shows if isSidebarOpen is true */}
        {isSidebarOpen && (
          <div className="activity-sidebar" style={{ flex: 1, background: '#fffafb', padding: '20px', borderRadius: '16px', border: '1px solid #f5bfd0', height: '70vh', overflowY: 'auto', minWidth: '250px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ color: '#a11d4f', margin: 0 }}>⚡ Live Activity</h3>
              
              {/* 🔥 NEW: Local Clear Button */}
              {logs.length > 0 && (
                <button 
                  onClick={() => setLogs([])} 
                  style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Clear Feed
                </button>
              )}
            </div>
            
            {logs.length === 0 && <p style={{ color: '#c08aa0', fontSize: '14px' }}>No activity yet.</p>}
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {logs.map((log, index) => (
                <div key={index} style={{ background: 'white', padding: '12px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', fontSize: '14px' }}>
                  <span style={{ fontWeight: 'bold', color: '#e8437a' }}>{log.user_name}</span> 
                  <span style={{ color: '#7b5565' }}> {log.action} </span> 
                  <span style={{ fontWeight: '600', color: '#4b1f33' }}>"{log.task_title}"</span>
                  <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px' }}>
                    🕒 {formatReadableTime(log.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
      
      <AddTaskModal 
        isModalOpen={isModalOpen} 
        closeModal={() => setIsModalOpen(false)} 
        onSaveTask={handleSaveNewTask} 
      />
    </div>
  );
};

export default Dashboard;