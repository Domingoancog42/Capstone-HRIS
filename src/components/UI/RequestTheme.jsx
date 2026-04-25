import React from 'react';
import { X } from 'lucide-react';

function joinClasses(...classNames) {
  return classNames.filter(Boolean).join(' ');
}

export function RequestSurface({
  children,
  className = '',
  embedded = false,
}) {
  return (
    <section
      className={joinClasses(
        'request-surface request-table-card',
        embedded ? 'request-table-card-embedded' : '',
        className,
      )}
    >
      {children}
    </section>
  );
}

export function RequestCardHeader({
  action = null,
  countLabel = '',
  icon: Icon = null,
  kicker,
  title,
}) {
  return (
    <div className="request-table-header">
      <div>
        <p className="dashboard-card-label">{kicker}</p>
        <h3>{title}</h3>
      </div>

      {Icon || countLabel || action ? (
        <div className="request-card-header-actions">
          {Icon ? (
            <span className="request-card-icon">
              <Icon size={18} strokeWidth={2.2} />
            </span>
          ) : countLabel ? (
            <span className="request-total-count">{countLabel}</span>
          ) : null}

          {action}
        </div>
      ) : null}
    </div>
  );
}

export function RequestApprovalHero({
  description = '',
  icon: Icon = null,
  kicker,
  note = 'Use the queue below to search, filter, and act on requests without jumping between screens.',
  noteLabel = 'Approval Workspace',
  title,
}) {
  return (
    <section className="request-surface request-approval-hero">
      <div className="request-approval-hero-main">
        <div className="request-approval-hero-copy">
          {Icon ? (
            <span className="request-card-icon request-approval-hero-icon">
              <Icon size={22} strokeWidth={2.2} />
            </span>
          ) : null}

          <div className="request-approval-hero-text">
            <p className="dashboard-section-kicker">{kicker}</p>
            <h2>{title}</h2>
            {description ? <p>{description}</p> : null}
          </div>
        </div>

        <div className="request-approval-hero-note">
          <span>{noteLabel}</span>
          <strong>Faster review flow</strong>
          <p>{note}</p>
        </div>
      </div>
    </section>
  );
}

export function RequestFormShell({
  children,
  employeeStrip = null,
  icon,
  kicker,
  title,
}) {
  return (
    <section className="request-surface request-form-card">
      <div className="request-card-header">
        <div>
          <p className="dashboard-card-label">{kicker}</p>
          <h3>{title}</h3>
        </div>
        {icon ? <span className="request-card-icon">{icon}</span> : null}
      </div>

      {employeeStrip}
      {children}
    </section>
  );
}

export function RequestTableShell({
  action = null,
  autoFit = false,
  children,
  countLabel,
  embedded = false,
  hideHeader = false,
  kicker,
  minWidthClassName = '',
  title,
}) {
  return (
    <RequestSurface embedded={embedded}>
      {!hideHeader ? (
        <RequestCardHeader
          action={action}
          countLabel={countLabel}
          kicker={kicker}
          title={title}
        />
      ) : null}

      <div className={joinClasses('request-table-scroll', autoFit ? 'request-table-scroll-fit' : '')}>
        <div
          className={joinClasses(
            'request-table',
            minWidthClassName,
            autoFit ? 'request-table-fit' : '',
          )}
        >
          {children}
        </div>
      </div>
    </RequestSurface>
  );
}

export function RequestModalHeader({
  kicker,
  onClose,
  title,
}) {
  return (
    <div className="user-modal-header">
      <div>
        <p className="dashboard-card-label">{kicker}</p>
        <h3>{title}</h3>
      </div>

      <button className="user-modal-close" onClick={onClose} type="button">
        <X size={16} strokeWidth={2.2} />
      </button>
    </div>
  );
}

export function RequestDetailGrid({ children }) {
  return <div className="request-review-grid">{children}</div>;
}

export function RequestDetailItem({
  detail,
  label,
  meta = '',
}) {
  return (
    <div className="request-review-item">
      <span>{label}</span>
      <strong>{detail}</strong>
      {meta ? <small>{meta}</small> : null}
    </div>
  );
}

export function RequestDetailSection({
  children,
  label,
}) {
  return (
    <div className="request-review-reason">
      <span>{label}</span>
      {typeof children === 'string' ? <p>{children}</p> : children}
    </div>
  );
}

export function RequestModalActionRow({ children }) {
  return <div className="user-modal-actions request-review-actions">{children}</div>;
}
