import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import RolePage from './pages/RolePage.jsx';
import ApplyPage from './pages/ApplyPage.jsx';
import Navbar from './components/Navbar.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/role/:roleId" element={<RolePage />} />
          <Route path="/apply/:roleId" element={<ApplyPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
