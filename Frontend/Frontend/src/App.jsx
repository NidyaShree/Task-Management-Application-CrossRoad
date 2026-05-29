import { BrowserRouter, Routes, Route } from 'react-router-dom';

// 1. You MUST import the component at the top of the file
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 2. The Route tells React: "If the URL is exactly '/', show the Login component" */}
        <Route path="/" element={<Login />} />
        
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/dashboard/:projectId" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;