import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Personalization from './pages/Personalization';
import Profile from './pages/Profile';
import Loading from './pages/Loading';
import Dashboard from './pages/Dashboard';
import Evaluation from './pages/Evaluation';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/onboarding" element={<Personalization />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/loading" element={<Loading />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/metrics" element={<Evaluation />} />
      </Routes>
    </Router>
  );
}

export default App;
