import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Breadcrumbs({ items = [] }) {
  if (!items.length) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className="dashboard-breadcrumbs">
      {items.map((item, index) => {
        const isLastItem = index === items.length - 1;

        return (
          <React.Fragment key={`${item.label}-${item.path ?? index}`}>
            {index > 0 ? (
              <ChevronRight
                aria-hidden="true"
                className="dashboard-breadcrumb-separator"
                size={14}
                strokeWidth={2.2}
              />
            ) : null}

            {item.path && !isLastItem ? (
              <Link className="dashboard-breadcrumb-link" to={item.path}>
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLastItem ? 'page' : undefined}
                className={`dashboard-breadcrumb-text${
                  isLastItem ? ' is-current' : ''
                }`}
              >
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
