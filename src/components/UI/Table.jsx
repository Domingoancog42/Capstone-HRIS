import React from 'react';
import { Ban, Check, Eye, FileText, X } from 'lucide-react';
import { RequestTableShell } from './RequestTheme';

function formatDateRange(formatDisplayDate, startDate, endDate) {
  if (!startDate) {
    return 'Not set';
  }

  if (!endDate || startDate === endDate) {
    return formatDisplayDate(startDate);
  }

  return `${formatDisplayDate(startDate)} -> ${formatDisplayDate(endDate)}`;
}

function formatTimeRange(formatDisplayTime, departureTime, timeReturned) {
  if (!departureTime && !timeReturned) {
    return 'Not set';
  }

  if (!departureTime || !timeReturned) {
    return [formatDisplayTime(departureTime), formatDisplayTime(timeReturned)]
      .filter((value) => value && value !== 'Not set')
      .join(' -> ');
  }

  return `${formatDisplayTime(departureTime)} -> ${formatDisplayTime(timeReturned)}`;
}

function formatFiledTimestampParts(value) {
  if (!value) {
    return {
      date: 'Not set',
      time: '',
    };
  }

  const normalizedValue = String(value).trim();
  const parsedTimestamp = new Date(normalizedValue.replace(' ', 'T'));

  if (Number.isNaN(parsedTimestamp.getTime())) {
    return {
      date: normalizedValue,
      time: '',
    };
  }

  return {
    date: new Intl.DateTimeFormat('en-PH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(parsedTimestamp),
    time: new Intl.DateTimeFormat('en-PH', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(parsedTimestamp),
  };
}

function renderFiledTimestamp(value) {
  const { date, time } = formatFiledTimestampParts(value);

  return (
    <span>
      <strong>{date}</strong>
      {time ? <small>{time}</small> : null}
    </span>
  );
}

function getItemKey(kind, item) {
  if (kind === 'travelOrder') {
    return item.to_id;
  }

  if (kind === 'passSlip') {
    return item.ps_id;
  }

  if (kind === 'compensatory') {
    return item.cto_id;
  }

  return item.leave_id;
}

function getTableMeta(kind, displayedCount, searchTerm) {
  if (kind === 'travelOrder') {
    return {
      countLabel: `${displayedCount} total travel order${displayedCount === 1 ? '' : 's'}`,
      emptyMessage: searchTerm.trim()
        ? 'No travel orders matched your search.'
        : 'No travel orders have been submitted yet.',
      headerClassName: 'request-row request-row-head travel-order-row',
      kicker: 'Travel Orders',
      loadingMessage: 'Loading travel orders...',
      minWidthClassName: 'travel-order-table',
      rowClassName: 'request-row travel-order-row',
      title: 'Travel order review',
    };
  }

  if (kind === 'passSlip') {
    return {
      countLabel: `${displayedCount} total pass slip${displayedCount === 1 ? '' : 's'}`,
      emptyMessage: searchTerm.trim()
        ? 'No pass slips matched your search.'
        : 'No pass slips have been submitted yet.',
      headerClassName: 'request-row request-row-head pass-slip-row',
      kicker: 'Pass Slips',
      loadingMessage: 'Loading pass slips...',
      minWidthClassName: 'pass-slip-table',
      rowClassName: 'request-row pass-slip-row',
      title: 'Pass slip review',
    };
  }

  if (kind === 'compensatory') {
    return {
      countLabel: `${displayedCount} total compensatory request${displayedCount === 1 ? '' : 's'}`,
      emptyMessage: searchTerm.trim()
        ? 'No compensatory requests matched your search.'
        : 'No compensatory requests have been submitted yet.',
      headerClassName: 'request-row request-row-head compensatory-row',
      kicker: 'Comp. Time Off',
      loadingMessage: 'Loading compensatory requests...',
      minWidthClassName: 'compensatory-table',
      rowClassName: 'request-row compensatory-row',
      title: 'Compensatory request review',
    };
  }

  return {
    countLabel: `${displayedCount} total request${displayedCount === 1 ? '' : 's'}`,
    emptyMessage: searchTerm.trim()
      ? 'No leave requests matched your search.'
      : 'No leave requests have been submitted yet.',
    headerClassName: 'request-row request-row-head',
    kicker: 'Admin Queue',
    loadingMessage: 'Loading leave requests...',
    minWidthClassName: '',
    rowClassName: 'request-row',
    title: 'Leave request review',
  };
}

function getReviewButtonLabel(kind) {
  if (kind === 'travelOrder') {
    return 'Review travel order';
  }

  if (kind === 'passSlip') {
    return 'Review pass slip';
  }

  if (kind === 'compensatory') {
    return 'Review compensatory request';
  }

  return 'Review leave request';
}

function getCancelButtonLabel(kind) {
  if (kind === 'travelOrder') {
    return 'Cancel travel order';
  }

  if (kind === 'passSlip') {
    return 'Cancel pass slip';
  }

  if (kind === 'compensatory') {
    return 'Cancel compensatory request';
  }

  return 'Cancel leave request';
}

function getApproveButtonLabel(kind) {
  if (kind === 'travelOrder') {
    return 'Approve travel order';
  }

  if (kind === 'passSlip') {
    return 'Approve pass slip';
  }

  if (kind === 'compensatory') {
    return 'Approve compensatory request';
  }

  return 'Approve leave request';
}

function getRejectButtonLabel(kind) {
  if (kind === 'travelOrder') {
    return 'Reject travel order';
  }

  if (kind === 'passSlip') {
    return 'Reject pass slip';
  }

  if (kind === 'compensatory') {
    return 'Reject compensatory request';
  }

  return 'Reject leave request';
}

function RequestActionIconButton({
  actionClassName = '',
  ariaLabel,
  disabled = false,
  icon: Icon,
  onClick,
  tooltip,
}) {
  const nextTooltip = tooltip || ariaLabel;

  return (
    <span className="request-action-tooltip-shell" data-tooltip={nextTooltip}>
      <button
        aria-label={ariaLabel}
        className={actionClassName}
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <Icon size={16} strokeWidth={2.2} />
      </button>
    </span>
  );
}

function renderHeader(kind) {
  if (kind === 'travelOrder') {
    return (
      <>
        <span>ID</span>
        <span>Employee</span>
        <span>Destination</span>
        <span>Travel Dates</span>
        <span>Details</span>
        <span>Filed On</span>
        <span>Status</span>
        <span>Actions</span>
      </>
    );
  }

  if (kind === 'passSlip') {
    return (
      <>
        <span>ID</span>
        <span>Employee</span>
        <span>Pass Date</span>
        <span>Time Schedule</span>
        <span>Destination</span>
        <span>Filed On</span>
        <span>Status</span>
        <span>Actions</span>
      </>
    );
  }

  if (kind === 'compensatory') {
    return (
      <>
        <span>ID</span>
        <span>Employee</span>
        <span>Hours Applied</span>
        <span>Inclusive Dates</span>
        <span>Filed On</span>
        <span>Status</span>
        <span>Actions</span>
      </>
    );
  }

  return (
    <>
      <span>ID</span>
      <span>Employee</span>
      <span>Division</span>
      <span>Leave Type</span>
      <span>Date</span>
      <span>Days</span>
      <span>Filed On</span>
      <span>Status</span>
      <span>Actions</span>
    </>
  );
}

function renderRowContent(kind, item, formatDayCount, formatDisplayDate, formatDisplayTime) {
  if (kind === 'travelOrder') {
    return (
      <>
        <span>{item.request_code}</span>

        <span>
          <strong>{item.employee_name}</strong>
          <small>{`${item.division} - ${item.designation}`}</small>
        </span>

        <span>
          <strong>{item.destination}</strong>
          <small>{item.purpose || 'No purpose provided.'}</small>
        </span>

        <span>
          <strong>{formatDateRange(formatDisplayDate, item.start_date, item.end_date)}</strong>
          <small>{formatDayCount(item.travel_days)}</small>
        </span>

        <span>
          <strong>{item.assistance_or_labor_allowed || 'No assistance or labor set.'}</strong>
          <small>{item.appropriations || 'No appropriations set.'}</small>
        </span>

        {renderFiledTimestamp(item.created_at)}
      </>
    );
  }

  if (kind === 'passSlip') {
    return (
      <>
        <span>{item.request_code}</span>

        <span>
          <strong>{item.employee_name}</strong>
          <small>{`${item.division} - ${item.designation}`}</small>
        </span>

        <span>
          <strong>{formatDisplayDate(item.pass_date)}</strong>
          <small>{item.employee_code || 'No employee code'}</small>
        </span>

        <span>
          <strong>
            {formatTimeRange(formatDisplayTime, item.departure_time, item.time_returned)}
          </strong>
          <small>Return by {formatDisplayTime(item.time_returned || '')}</small>
        </span>

        <span>
          <strong>{item.destination}</strong>
          <small>{item.purpose || 'No purpose provided.'}</small>
        </span>

        {renderFiledTimestamp(item.created_at)}
      </>
    );
  }

  if (kind === 'compensatory') {
    return (
      <>
        <span>{item.request_code}</span>

        <span>
          <strong>{item.employee_name}</strong>
          <small>{`${item.division} - ${item.designation}`}</small>
        </span>

        <span>
          <strong>{item.hours_applied}</strong>
          <small>hours applied</small>
        </span>

        <span>
          <strong>{formatDateRange(formatDisplayDate, item.start_date, item.end_date)}</strong>
          <small>{formatDayCount(item.inclusive_days)}</small>
        </span>

        {renderFiledTimestamp(item.created_at)}
      </>
    );
  }

  return (
    <>
      <span>{item.request_code}</span>

      <span>
        <strong>{item.employee_name}</strong>
      </span>

      <span>
        <strong>{item.division}</strong>
        <small>{item.designation}</small>
      </span>

      <span>{item.leave_type}</span>
      <span>{formatDateRange(formatDisplayDate, item.start_date, item.end_date)}</span>
      <span>{formatDayCount(item.requested_days)}</span>
      {renderFiledTimestamp(item.created_at)}
    </>
  );
}

export default function Table({
  autoFit = false,
  canCancelItem,
  canDecideItem,
  formatDayCount,
  formatDisplayDate,
  formatDisplayTime,
  getDecisionDisabledReason,
  isLoading,
  isDecisionDisabled,
  items = [],
  kind = 'leave',
  onApprove,
  onCancel,
  onReview,
  onReject,
  onViewForm,
  pendingStatus = 1,
  renderStatusPill,
  searchTerm = '',
  totalCount,
  toolbar,
}) {
  const displayedCount = totalCount ?? items.length;
  const meta = getTableMeta(kind, displayedCount, searchTerm);
  const canViewForm =
    (kind === 'leave' ||
      kind === 'travelOrder' ||
      kind === 'compensatory' ||
      kind === 'passSlip') &&
    Boolean(onViewForm);
  const formButtonTitle = (() => {
    if (kind === 'travelOrder') {
      return 'View Travel Order Form';
    }

    if (kind === 'compensatory') {
      return 'View CTO Form';
    }

    if (kind === 'passSlip') {
      return 'View Pass Slip Form';
    }

    return 'View CS Form No. 6';
  })();
  const reviewButtonLabel = getReviewButtonLabel(kind);
  const approveButtonLabel = getApproveButtonLabel(kind);
  const rejectButtonLabel = getRejectButtonLabel(kind);
  const cancelButtonLabel = getCancelButtonLabel(kind);

  return (
    <RequestTableShell
      autoFit={autoFit}
      countLabel={meta.countLabel}
      hideHeader
      kicker={meta.kicker}
      minWidthClassName={meta.minWidthClassName}
      title={meta.title}
    >
      {toolbar && (
        <div className="table-integrated-toolbar">
          {toolbar}
        </div>
      )}
      <div className={meta.headerClassName}>{renderHeader(kind)}</div>

      {isLoading ? (
        <div className="user-management-empty">{meta.loadingMessage}</div>
      ) : items.length === 0 ? (
        <div className="user-management-empty">{meta.emptyMessage}</div>
      ) : (
        items.map((item) => {
          const isDecisionAllowed = canDecideItem
            ? canDecideItem(item)
            : Number(item.status) === pendingStatus;
          const isCancelAllowed = canCancelItem
            ? canCancelItem(item)
            : Number(item.status) === pendingStatus;
          const isApprovalDecisionDisabled = isDecisionDisabled?.(item) ?? false;
          const decisionDisabledReason = (!isDecisionAllowed || isApprovalDecisionDisabled)
            ? getDecisionDisabledReason?.(item) || ''
            : '';

          return (
            <div className={meta.rowClassName} key={getItemKey(kind, item)}>
              {renderRowContent(
                kind,
                item,
                formatDayCount,
                formatDisplayDate,
                formatDisplayTime,
              )}

              <span>{renderStatusPill(item)}</span>

              <div className="request-row-actions">
                <RequestActionIconButton
                  actionClassName="request-review-button request-table-action-button"
                  ariaLabel={reviewButtonLabel}
                  icon={Eye}
                  onClick={() => onReview?.(item)}
                  tooltip={reviewButtonLabel}
                />

                {canViewForm ? (
                  <RequestActionIconButton
                    actionClassName="request-action-button request-action-form request-view-form-button request-table-action-button"
                    ariaLabel={formButtonTitle}
                    icon={FileText}
                    onClick={() => onViewForm(item)}
                    tooltip={formButtonTitle}
                  />
                ) : null}

                <RequestActionIconButton
                  actionClassName="request-action-button request-action-approve request-table-action-button"
                  ariaLabel={approveButtonLabel}
                  disabled={!isDecisionAllowed || isApprovalDecisionDisabled}
                  icon={Check}
                  onClick={() => onApprove?.(item)}
                  tooltip={decisionDisabledReason || approveButtonLabel}
                />

                <RequestActionIconButton
                  actionClassName="request-action-button request-action-reject request-table-action-button"
                  ariaLabel={rejectButtonLabel}
                  disabled={!isDecisionAllowed || isApprovalDecisionDisabled}
                  icon={X}
                  onClick={() => onReject?.(item)}
                  tooltip={decisionDisabledReason || rejectButtonLabel}
                />

                <RequestActionIconButton
                  actionClassName="request-action-button request-action-cancel request-table-action-button"
                  ariaLabel={cancelButtonLabel}
                  disabled={!isCancelAllowed}
                  icon={Ban}
                  onClick={() => onCancel?.(item)}
                  tooltip={isCancelAllowed ? cancelButtonLabel : 'Only pending requests can be cancelled'}
                />
              </div>
            </div>
          );
        })
      )}
    </RequestTableShell>
  );
}
