import { useState } from 'react';

const CreateWorkspace = ({ onCreate }) => {
  const [workspaceName, setWorkspaceName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (workspaceName.trim()) {
      onCreate(workspaceName);
    }
  };

  return (
    <form className="workspace-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label">Workspace Name</label>
        <input 
          type="text" 
          className="form-input" 
          placeholder="e.g., Marketing Team Alpha"
          value={workspaceName}
          onChange={(e) => setWorkspaceName(e.target.value)}
          required 
        />
      </div>
      <button type="submit" className="btn-primary">Create Workspace</button>
    </form>
  );
};

export default CreateWorkspace;