import { Link } from 'react-router-dom';

/**
 * RoleCard
 * Displays a single job role as a clickable card.
 *
 * @param {{ id, title, location, preview }} role
 */
export default function RoleCard({ role }) {
  const excerpt = role.preview ?? role.jd_excerpt ?? '';
  // Strip leading markdown headings/bold for a clean card preview.
  const cleanExcerpt = excerpt
    .replace(/^#+\s.*$/gm, '')
    .replace(/\*\*/g, '')
    .trim();

  return (
    <Link to={`/role/${role.id}`} className="role-card">
      <div className="role-card-title">{role.title}</div>
      <div className="role-card-meta">
        {role.department && (
          <span className="badge badge-grey">{role.department}</span>
        )}
        {role.location && (
          <span className="badge badge-blue">📍 {role.location}</span>
        )}
        <span className="badge badge-green">● Open</span>
      </div>
      {role.comp_band && (
        <p className="text-sm text-muted mt-4">💰 {role.comp_band}</p>
      )}
      {cleanExcerpt && (
        <p className="role-card-preview">{cleanExcerpt}…</p>
      )}
      <div className="flex items-center gap-8 mt-4">
        <span className="btn btn-primary btn-sm">View Role →</span>
      </div>
    </Link>
  );
}
