import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <span>🩺</span>
        MedFinder
        <span className="navbar-tagline">Careers</span>
      </Link>
      <Link to="/" className="btn btn-outline btn-sm">
        View Open Roles
      </Link>
    </nav>
  );
}
