import React from 'react';
import { Ban, Eye, FileText } from 'lucide-react';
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

function getTableMeta(kind, displayedCount) {
  if (kind === 'travelOrder') {
    return {
      countLabel: `${displayedCount} total request${displayedCount === 1 ? '' : 's'}`,
      emptyMessage: 'Your submitted travel orders will appear here.',
      headerClassName: 'request-row request-row-head travel-order-history-row',
      loadingMessage: 'Loading your travel orders...',
      minWidthClassName: 'travel-order-history-table',
      rowClassName: 'request-row travel-order-history-row',
      title: 'Travel order history',
    };
  }

  if (kind === 'passSlip') {
    return {
      countLabel: `${displayedCount} total request${displayedCount === 1 ? '' : 's'}`,
      emptyMessage: 'Your submitted pass slips will appear here.',
      headerClassName: 'request-row request-row-head pass-slip-history-row',
      loadingMessage: 'Loading your pass slips...',
      minWidthClassName: 'pass-slip-history-table',
      rowClassName: 'request-row pass-slip-history-row',
      title: 'Pass slip history',
    };
  }

  if (kind === 'compensatory') {
    return {
      countLabel: `${displayedCount} total request${displayedCount === 1 ? '' : 's'}`,
      emptyMessage: 'Your submitted compensatory requests will appear here.',
      headerClassName: 'request-row request-row-head compensatory-history-row',
      loadingMessage: 'Loading your compensatory requests...',
      minWidthClassName: 'compensatory-history-table',
      rowClassName: 'request-row compensatory-history-row',
      title: 'Compensatory request history',
    };
  }

  return {
    countLabel: `${displayedCount} total request${displayedCount === 1 ? '' : 's'}`,
    emptyMessage: 'Your submitted leave requests will appear here.',
    headerClassName: 'request-row request-row-head request-row-history',
    loadingMessage: 'Loading your leave requests...',
    minWidthClassName: 'request-table-history',
    rowClassName: 'request-row request-row-history',
    title: 'Leave request history',
  };
}

function renderHeader(kind) {
  if (kind === 'travelOrder') {
    return (
      <>
        <span>ID</span>
        <span>Destination</span>
        <span>Travel Dates</span>
        <span>Days</span>
        <span>Filed On</span>
        <span>Status</span>
        <span>Action</span>
      </>
    );
  }

  if (kind === 'passSlip') {
    return (
      <>
        <span>ID</span>
        <span>Pass Date</span>
        <span>Time Schedule</span>
        <span>Destination</span>
        <span>Filed On</span>
        <span>Status</span>
        <span>Action</span>
      </>
    );
  }

  if (kind === 'compensatory') {
    return (
      <>
        <span>ID</span>
        <span>Hours Applied</span>
        <span>Inclusive Dates</span>
        <span>Days</span>
        <span>Filed On</span>
        <span>Status</span>
        <span>Action</span>
      </>
    );
  }

  return (
    <>
      <span>ID</span>
      <span>Leave Type</span>
      <span>Start Date</span>
      <span>End Date</span>
      <span>Days</span>
      <span>Filed On</span>
      <span>Status</span>
      <span>Action</span>
    </>
  );
}

function renderRowContent(kind, item, formatDayCount, formatDisplayDate, formatDisplayTime) {
  if (kind === 'travelOrder') {
    return (
      <>
        <span>{item.request_code}</span>
        <span>
          <strong>{item.destination}</strong>
          <small>{item.purpose || 'No purpose provided.'}</small>
        </span>
        <span>{formatDateRange(formatDisplayDate, item.start_date, item.end_date)}</span>
        <span>{formatDayCount(item.travel_days)}</span>
        {renderFiledTimestamp(item.created_at)}
      </>
    );
  }

  if (kind === 'passSlip') {
    return (
      <>
        <span>{item.request_code}</span>
        <span>{formatDisplayDate(item.pass_date)}</span>
        <span>{formatTimeRange(formatDisplayTime, item.departure_time, item.time_returned)}</span>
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
        <span>{item.hours_applied}</span>
        <span>{formatDateRange(formatDisplayDate, item.start_date, item.end_date)}</span>
        <span>{formatDayCount(item.inclusive_days)}</span>
        {renderFiledTimestamp(item.created_at)}
      </>
    );
  }

  return (
    <>
      <span>{item.request_code}</span>
      <span>{item.leave_type}</span>
      <span>{formatDisplayDate(item.start_date)}</span>
      <span>{formatDisplayDate(item.end_date)}</span>
      <span>{formatDayCount(item.requested_days)}</span>
      {renderFiledTimestamp(item.created_at)}
    </>
  );
}

export default function HistoryTable({
  formatDayCount,
  formatDisplayDate,
  formatDisplayTime,
  headerAction = null,
  isLoading,
  items = [],
  kind = 'leave',
  onCancel,
  onReview,
  onViewForm,
  pendingStatus = 1,
  renderStatusPill,
  totalCount,
}) {
  const displayedCount = totalCount ?? items.length;
  const meta = getTableMeta(kind, displayedCount);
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

  return (
    <RequestTableShell
      action={headerAction}
      countLabel={meta.countLabel}
      embedded
      kicker="My Requests"
      minWidthClassName={meta.minWidthClassName}
      title={meta.title}
    >
      <div className={meta.headerClassName}>{renderHeader(kind)}</div>

      {isLoading ? (
        <div className="user-management-empty">{meta.loadingMessage}</div>
      ) : items.length === 0 ? (
        <div className="user-management-empty">{meta.emptyMessage}</div>
      ) : (
        items.map((item) => {
          const isPending = Number(item.status) === pendingStatus;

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
                <button
                  className="request-review-button"
                  onClick={() => onReview?.(item)}
                  type="button"
                >
                  <Eye size={15} strokeWidth={2.2} />
                  <span>View</span>
                </button>

                {canViewForm ? (
                  <button
                    className="request-review-button"
                    onClick={() => onViewForm(item)}
                    title={formButtonTitle}
                    type="button"
                  >
                    <FileText size={15} strokeWidth={2.2} />
                    <span>Form</span>
                  </button>
                ) : null}

                <button
                  className="request-action-button request-action-cancel"
                  disabled={!isPending}
                  onClick={() => onCancel?.(item)}
                  type="button"
                >
                  <Ban size={15} strokeWidth={2.2} />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          );
        })
      )}
    </RequestTableShell>
  );
}
