import { useEffect, useState } from 'react';
import { listOpenRoles } from '../services/mcpClient.js';
import RoleCard from '../components/RoleCard.jsx';

export default function HomePage() {
  const [roles,   setRoles]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    listOpenRoles()
      .then(setRoles)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container">
      {/* Hero */}
      <div className="page-hero">
        <h1>Find Your Role at MedFinder</h1>
        <p>
          We're building AI-powered healthcare hiring. Join us and help reshape
          how medical talent connects with opportunity.
        </p>
      </div>

      {/* Content */}
      {loading && (
        <div className="loading-center">
          <div className="spinner" />
          Loading open roles…
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          ⚠️ Could not load roles: {error}
        </div>
      )}

      {!loading && !error && roles.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '48px' }}>
          <p style={{ fontSize: '2rem', marginBottom: '12px' }}>🔍</p>
          <p className="text-muted">No open roles right now. Check back soon!</p>
        </div>
      )}

      {!loading && !error && roles.length > 0 && (
        <>
          <div className="flex items-center justify-between mb-16">
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>
              {roles.length} Open Position{roles.length !== 1 ? 's' : ''}
            </h2>
            <span className="badge badge-green">● Actively Hiring</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {roles.map((role) => (
              <RoleCard key={role.id ?? role.slug} role={role} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
