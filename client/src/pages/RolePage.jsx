import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getRoleOverview } from '../services/mcpClient.js';

export default function RolePage() {
  const { roleId } = useParams();
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    getRoleOverview(roleId)
      .then(setRole)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [roleId]);

  if (loading) {
    return (
      <div className="container loading-center">
        <div className="spinner" />
        Loading role details…
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-24">
        <div className="alert alert-error">⚠️ {error}</div>
        <Link to="/" className="btn btn-ghost">← Back to roles</Link>
      </div>
    );
  }

  if (!role) return null;

  const jd = role.jd_markdown ?? role.description ?? role.full_description ?? '';

  return (
    <div className="container-sm">
      <Link to="/" className="btn btn-ghost btn-sm mb-16" style={{ marginBottom: 20 }}>
        ← All Roles
      </Link>

      {/* Header card */}
      <div className="card mb-16">
        <div className="flex items-center justify-between gap-12" style={{ flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, marginBottom: 8 }}>
              {role.title ?? 'Open Role'}
            </h1>
            <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
              {role.department && (
                <span className="badge badge-grey">{role.department}</span>
              )}
              {role.location && (
                <span className="badge badge-blue">📍 {role.location}</span>
              )}
              {role.type && (
                <span className="badge badge-grey">{role.type}</span>
              )}
              <span className="badge badge-green">● Open</span>
            </div>
            {role.comp_band && (
              <div className="text-sm mt-8" style={{ color: 'var(--color-text-muted)' }}>
                💰 {role.comp_band}
              </div>
            )}
          </div>

          <Link
            to={`/apply/${role.id ?? roleId}`}
            className="btn btn-primary btn-lg"
          >
            Apply Now →
          </Link>
        </div>
      </div>

      {/* About this Role */}
      <div className="card">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 16 }}>
          About this Role
        </h2>

        {jd ? (
          <div className="markdown-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{jd}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-muted">No description provided.</p>
        )}

        {Array.isArray(role.application_questions) && role.application_questions.length > 0 && (
          <>
            <hr className="divider" />
            <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>
              What we'll ask
            </h2>
            <ul style={{ paddingLeft: 20, lineHeight: 1.75 }}>
              {role.application_questions.map((q) => (
                <li key={q.id}>
                  {q.prompt}
                  {q.required && <span style={{ color: 'var(--color-text-muted)' }}> (required)</span>}
                </li>
              ))}
            </ul>
          </>
        )}

        {role.application_instructions && (
          <>
            <hr className="divider" />
            <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>
              How to Apply
            </h2>
            <div className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {role.application_instructions}
              </ReactMarkdown>
            </div>
          </>
        )}

        <hr className="divider" />
        <div className="flex" style={{ justifyContent: 'center' }}>
          <Link
            to={`/apply/${role.id ?? roleId}`}
            className="btn btn-primary btn-lg"
          >
            Apply for this Role →
          </Link>
        </div>
      </div>
    </div>
  );
}
