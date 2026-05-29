import { useState } from 'react';

const JoinWorkspace = ({ onJoin }) => {
  const [joinCode, setJoinCode] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (joinCode.trim()) {
      onJoin(joinCode.toUpperCase());
    }
  };

  return (
    <form className="workspace-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label">6-Digit Join Code</label>
        <input 
          type="text" 
          className="form-input join-code-input" 
          placeholder="e.g., OFFICE-99"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value)}
          maxLength={10}
          required 
        />
      </div>
      <button type="submit" className="btn-primary">Join Workspace</button>
    </form>
  );
};

export default JoinWorkspace;