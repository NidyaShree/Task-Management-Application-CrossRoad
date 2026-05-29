// src/components/FilterBar.jsx
import './FilterBar.css';

const FilterBar = ({ searchQuery, setSearchQuery }) => {
  return (
    <div className="filter-container">
      <input
        type="text"
        placeholder="Search tasks..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="filter-input"
      />
      {searchQuery && (
        <button 
          className="clear-btn" 
          onClick={() => setSearchQuery('')}
        >
          ×
        </button>
      )}
    </div>
  );
};

export default FilterBar;