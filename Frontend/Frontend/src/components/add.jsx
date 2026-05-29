// src/components/add.jsx
import { useState } from 'react';
import './add.css';

const AddTaskModal = ({ isModalOpen, closeModal, onSaveTask }) => {
  // The form state lives here now, isolated from the Dashboard!
  const [taskFormData, setTaskFormData] = useState({
    title: '',
    description: '',
    dueDate: ''
  });

  // If the dashboard says the modal is closed, render nothing at all
  if (!isModalOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setTaskFormData({ ...taskFormData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (taskFormData.title.trim() === '') return;

    // Send the completed form data back up to the Dashboard
    onSaveTask(taskFormData);
    
    // Reset the form for next time
    setTaskFormData({ title: '', description: '', dueDate: '' });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2 className="modal-title">Create a New Task</h2>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Task Title *</label>
            <input 
              type="text" 
              name="title"
              required
              value={taskFormData.title}
              onChange={handleInputChange}
              className="form-input"
              placeholder="e.g., Fix the database bug"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea 
              name="description"
              value={taskFormData.description}
              onChange={handleInputChange}
              className="form-textarea"
              placeholder="Add some details..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Due Date</label>
            <input 
              type="date" 
              name="dueDate"
              value={taskFormData.dueDate}
              onChange={handleInputChange}
              className="form-input"
            />
          </div>

          <div className="modal-actions">
            <button type="button" onClick={closeModal} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" className="btn-save">
              Save Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTaskModal;