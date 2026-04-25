import React from 'react';

export default function AdminModulePageLayout({
  copy,
  kicker,
  moduleLabel,
  statusCopy,
  title,
  user,
}) {
  return (
    <>
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">{kicker}</p>
          <h2>{title}</h2>
        </div>
        <p className="dashboard-section-copy">{copy}</p>
      </div>

      <div className="dashboard-grid">
        <article className="dashboard-card dashboard-card-primary">
          <p className="dashboard-card-label">Module</p>
          <h2>{moduleLabel}</h2>
          <p>{copy}</p>
        </article>

        <article className="dashboard-card">
          <p className="dashboard-card-label">Current User</p>
          <h2>{user?.username ?? 'admin'}</h2>
          <p>Role: {user?.role ?? 'Admin'}</p>
        </article>

        <article className="dashboard-card">
          <p className="dashboard-card-label">Status</p>
          <h2>Ready</h2>
          <p>{statusCopy}</p>
        </article>
      </div>
    </>
  );
}
