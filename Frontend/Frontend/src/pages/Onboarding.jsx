import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CreateWorkspace from '../components/createworkspace';
import JoinWorkspace from '../components/joinworkspace';
import '../components/workspace.css'; 
import './Onboarding.css'; 

const Onboarding = () => {
  const [activeTab, setActiveTab] = useState('join'); // 'join' or 'create'
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // ==========================================
  // 🚀 API Call to Create a Workspace
  // ==========================================
  const handleCreateWorkspace = async (name) => {
    try {
      setError(null);

      // 1. Grab the logged-in user from storage
      const storedUser = JSON.parse(localStorage.getItem('user'));
      if (!storedUser || !storedUser.user_id) {
        throw new Error('You must be logged in to create an office. Please log in again.');
      }

      const response = await fetch('http://localhost:5000/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // 2. Send the REAL user_id dynamically
        body: JSON.stringify({ name, user_id: storedUser.user_id })
      });

      if (!response.ok) throw new Error('Failed to create workspace');
      
      const newWorkspace = await response.json();
      navigate(`/dashboard/${newWorkspace.join_code}`);
    } catch (err) {
      setError(err.message);
    }
  };

  // ==========================================
  // 🚀 API Call to Join a Workspace
  // ==========================================
  const handleJoinWorkspace = async (code) => {
    try {
      setError(null);

      // 1. Grab the logged-in user from storage
      const storedUser = JSON.parse(localStorage.getItem('user'));
      if (!storedUser || !storedUser.user_id) {
        throw new Error('You must be logged in to join an office. Please log in again.');
      }

      const response = await fetch('http://localhost:5000/api/workspaces/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // 2. 🔥 FIX: Send 'join_code' instead of 'name'
        body: JSON.stringify({ join_code: code, user_id: storedUser.user_id })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText || 'Invalid Join Code');
      }

      navigate(`/dashboard/${code}`);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="onboarding-container">
      <div className="onboarding-card">
        <div className="onboarding-header">
          <h1 className="onboarding-title">The Crossroads</h1>
          <p className="onboarding-subtitle">Where would you like to go today?</p>
        </div>

        <div className="tab-container">
          <button 
            className={`tab-button ${activeTab === 'join' ? 'active' : ''}`}
            onClick={() => setActiveTab('join')}
          >
            Join Office
          </button>
          <button 
            className={`tab-button ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            Create Office
          </button>
        </div>

        <div className="form-container">
          {error && <div className="error-banner">⚠️ {error}</div>}
          
          {activeTab === 'join' ? (
            <JoinWorkspace onJoin={handleJoinWorkspace} />
          ) : (
            <CreateWorkspace onCreate={handleCreateWorkspace} />
          )}
        </div>

        <div className="personal-section">
          <div className="divider">
            <span>OR</span>
          </div>
          <button 
            className="btn-personal"
            onClick={() => navigate('/dashboard/personal-workspace')}
          >
            👤 Go to Personal Workspace
          </button>
        </div>

      </div>
    </div>
  );
};

export default Onboarding;