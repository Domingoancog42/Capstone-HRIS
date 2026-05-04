import React from 'react';
import { FileText } from 'lucide-react';
import {
  RequestDetailGrid,
  RequestDetailItem,
  RequestDetailSection,
  RequestModalActionRow,
  RequestModalHeader,
} from './RequestTheme';

const DEFAULT_CREATE_META = {
  compensatory: {
    kicker: 'Compensatory Time Off',
    submitLabel: 'Submit Compensatory Time Off',
    title: 'Create Compensatory Request',
  },
  leave: {
    kicker: 'Leave Request',
    submitLabel: 'Submit Leave Request',
    title: 'Create Leave Request',
  },
  passSlip: {
    kicker: 'Pass Slip',
    submitLabel: 'Submit Pass Slip',
    title: 'Create Pass Slip',
  },
  travelOrder: {
    kicker: 'Travel Order',
    submitLabel: 'Submit Travel Order',
    title: 'Create Travel Order',
  },
};

function defaultFormatDisplayDate(value) {
  return value || 'Not set';
}

function defaultFormatDisplayTime(value) {
  return value || 'Not set';
}

function defaultFormatDayCount(value) {
  return String(value ?? 0);
}

function formatFiledOnLabel(value) {
  if (!value) {
    return 'Filed on Not set';
  }

  const normalizedValue = String(value).trim();
  const parsedTimestamp = new Date(normalizedValue.replace(' ', 'T'));

  if (Number.isNaN(parsedTimestamp.getTime())) {
    return `Filed on ${normalizedValue}`;
  }

  const formattedDate = new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsedTimestamp);
  const formattedTime = new Intl.DateTimeFormat('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsedTimestamp);

  return `Filed on ${formattedDate} at ${formattedTime}`;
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

function formatApprovalSummary(selectedItem, formatDayCount) {
  const summaryParts = [];

  if (selectedItem.approval_pay_type) {
    summaryParts.push(`Pay type: ${selectedItem.approval_pay_type}`);
  }

  if (
    selectedItem.approved_days_with_pay !== null &&
    selectedItem.approved_days_with_pay !== undefined
  ) {
    summaryParts.push(`With pay: ${formatDayCount(selectedItem.approved_days_with_pay)}`);
  }

  if (
    selectedItem.approved_days_without_pay !== null &&
    selectedItem.approved_days_without_pay !== undefined
  ) {
    summaryParts.push(`Without pay: ${formatDayCount(selectedItem.approved_days_without_pay)}`);
  }

  return summaryParts.join(' | ');
}

function renderEmployeeSelection(employeeOptions, formValues, onChange, id) {
  return (
    <label className="user-modal-field request-create-field-wide" htmlFor={id}>
      <span>
        Employee <strong className="request-required">*</strong>
      </span>
      <select
        id={id}
        name="employeeSelection"
        onChange={onChange}
        value={formValues.employeeSelection}
      >
        <option value="">
          {employeeOptions.length === 0 ? 'No employees available' : 'Select employee'}
        </option>
        {employeeOptions.map((employee) => (
          <option key={employee.employeeSelection} value={employee.employeeSelection}>
            {employee.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function renderCreateFields(kind, {
  activeLeaveTypes,
  employeeOptions,
  formValues,
  onChange,
  showEmployeeSelection,
}) {
  if (kind === 'travelOrder') {
    return (
      <>
        {showEmployeeSelection
          ? renderEmployeeSelection(
              employeeOptions,
              formValues,
              onChange,
              'travel-order-employee',
            )
          : null}

        <label className="user-modal-field" htmlFor="travel-order-destination">
          <span>
            Destination <strong className="request-required">*</strong>
          </span>
          <input
            id="travel-order-destination"
            name="destination"
            onChange={onChange}
            placeholder="Enter travel destination"
            value={formValues.destination}
          />
        </label>

        <label className="user-modal-field" htmlFor="travel-order-purpose">
          <span>Purpose</span>
          <input
            id="travel-order-purpose"
            name="purpose"
            onChange={onChange}
            placeholder="Enter travel purpose"
            value={formValues.purpose}
          />
        </label>

        <label className="user-modal-field" htmlFor="travel-order-start-date">
          <span>
            Start Date <strong className="request-required">*</strong>
          </span>
          <input
            id="travel-order-start-date"
            name="startDate"
            onChange={onChange}
            type="date"
            value={formValues.startDate}
          />
        </label>

        <label className="user-modal-field" htmlFor="travel-order-end-date">
          <span>
            End Date <strong className="request-required">*</strong>
          </span>
          <input
            id="travel-order-end-date"
            name="endDate"
            onChange={onChange}
            type="date"
            value={formValues.endDate}
          />
        </label>

        <label className="user-modal-field" htmlFor="travel-order-assistance">
          <span>Assistance or Labor Allowed</span>
          <input
            id="travel-order-assistance"
            name="assistanceOrLaborAllowed"
            onChange={onChange}
            placeholder="Enter assistance or labor details"
            value={formValues.assistanceOrLaborAllowed}
          />
        </label>

        <label className="user-modal-field" htmlFor="travel-order-appropriations">
          <span>Appropriations</span>
          <input
            id="travel-order-appropriations"
            name="appropriations"
            onChange={onChange}
            placeholder="Enter appropriation details"
            value={formValues.appropriations}
          />
        </label>

        <label className="user-modal-field request-create-field-wide" htmlFor="travel-order-remarks">
          <span>Remarks</span>
          <textarea
            id="travel-order-remarks"
            name="remarks"
            onChange={onChange}
            placeholder="Add travel notes or remarks."
            rows={5}
            value={formValues.remarks}
          />
        </label>
      </>
    );
  }

  if (kind === 'passSlip') {
    return (
      <>
        {showEmployeeSelection
          ? renderEmployeeSelection(
              employeeOptions,
              formValues,
              onChange,
              'pass-slip-employee',
            )
          : null}

        <label className="user-modal-field" htmlFor="pass-slip-date">
          <span>
            Pass Date <strong className="request-required">*</strong>
          </span>
          <input
            id="pass-slip-date"
            name="passDate"
            onChange={onChange}
            type="date"
            value={formValues.passDate}
          />
        </label>

        <label className="user-modal-field" htmlFor="pass-slip-departure-time">
          <span>
            Departure Time <strong className="request-required">*</strong>
          </span>
          <input
            id="pass-slip-departure-time"
            name="departureTime"
            onChange={onChange}
            type="time"
            value={formValues.departureTime}
          />
        </label>

        <label className="user-modal-field" htmlFor="pass-slip-time-returned">
          <span>
            Time Returned <strong className="request-required">*</strong>
          </span>
          <input
            id="pass-slip-time-returned"
            min={formValues.departureTime || undefined}
            name="timeReturned"
            onChange={onChange}
            type="time"
            value={formValues.timeReturned}
          />
        </label>

        <label className="user-modal-field request-create-field-wide" htmlFor="pass-slip-destination">
          <span>
            Destination <strong className="request-required">*</strong>
          </span>
          <input
            id="pass-slip-destination"
            name="destination"
            onChange={onChange}
            placeholder="Enter destination"
            value={formValues.destination}
          />
        </label>

        <label className="user-modal-field request-create-field-wide" htmlFor="pass-slip-purpose">
          <span>Purpose</span>
          <textarea
            id="pass-slip-purpose"
            name="purpose"
            onChange={onChange}
            placeholder="Add the reason for the pass slip."
            rows={5}
            value={formValues.purpose}
          />
        </label>
      </>
    );
  }

  if (kind === 'compensatory') {
    return (
      <>
        {showEmployeeSelection
          ? renderEmployeeSelection(
              employeeOptions,
              formValues,
              onChange,
              'compensatory-employee',
            )
          : null}

        <label className="user-modal-field" htmlFor="compensatory-hours">
          <span>
            Number of Hours Applied For <strong className="request-required">*</strong>
          </span>
          <input
            id="compensatory-hours"
            inputMode="decimal"
            max="4"
            min="0.01"
            name="hoursApplied"
            onChange={onChange}
            placeholder="Max 4 hours per request"
            step="0.01"
            type="number"
            value={formValues.hoursApplied}
          />
        </label>

        <label className="user-modal-field" htmlFor="compensatory-start-date">
          <span>
            Inclusive Start Date <strong className="request-required">*</strong>
          </span>
          <input
            id="compensatory-start-date"
            name="startDate"
            onChange={onChange}
            type="date"
            value={formValues.startDate}
          />
        </label>

        <label className="user-modal-field request-create-field-wide" htmlFor="compensatory-end-date">
          <span>
            Inclusive End Date <strong className="request-required">*</strong>
          </span>
          <input
            id="compensatory-end-date"
            min={formValues.startDate || undefined}
            name="endDate"
            onChange={onChange}
            type="date"
            value={formValues.endDate}
          />
        </label>
      </>
    );
  }

  return (
    <>
      {showEmployeeSelection
        ? renderEmployeeSelection(employeeOptions, formValues, onChange, 'admin-create-employee')
        : null}

      <label className="user-modal-field request-create-field-wide" htmlFor="admin-create-leave-type">
        <span>
          Type of Leave <strong className="request-required">*</strong>
        </span>
        <select
          disabled={activeLeaveTypes.length === 0}
          id="admin-create-leave-type"
          name="leaveType"
          onChange={onChange}
          value={formValues.leaveType}
        >
          <option value="">
            {activeLeaveTypes.length === 0 ? 'No leave types available' : 'Select leave type'}
          </option>
          {activeLeaveTypes.map((leaveType) => (
            <option key={leaveType.id} value={leaveType.name}>
              {leaveType.name}
            </option>
          ))}
        </select>
      </label>

      <label className="user-modal-field" htmlFor="admin-create-start-date">
        <span>
          Start Date <strong className="request-required">*</strong>
        </span>
        <input
          id="admin-create-start-date"
          name="startDate"
          onChange={onChange}
          type="date"
          value={formValues.startDate}
        />
      </label>

      <label className="user-modal-field" htmlFor="admin-create-end-date">
        <span>
          End Date <strong className="request-required">*</strong>
        </span>
        <input
          id="admin-create-end-date"
          min={formValues.startDate || undefined}
          name="endDate"
          onChange={onChange}
          type="date"
          value={formValues.endDate}
        />
      </label>

      <label className="user-modal-field request-create-field-wide" htmlFor="admin-create-reason">
        <span>Reason</span>
        <textarea
          id="admin-create-reason"
          name="reason"
          onChange={onChange}
          placeholder="Enter reason for leave (optional)"
          rows={5}
          value={formValues.reason}
        />
      </label>
    </>
  );
}

function renderCreateHelpers(
  kind,
  selectedEmployee,
  rangeDays,
  createError,
  formValues,
  formatDayCount,
  formatDisplayDate,
  formatDisplayTime,
) {
  const helperLines = [];

  if (createError) {
    helperLines.push(
      <p className="auth-error request-create-field-wide" key="error">
        {createError}
      </p>,
    );
  }

  if (selectedEmployee) {
    helperLines.push(
      <p className="request-create-helper request-create-field-wide" key="employee">
        {selectedEmployee.division} - {selectedEmployee.designation}
      </p>,
    );
  }

  if (kind === 'travelOrder' && rangeDays > 0) {
    helperLines.push(
      <p className="request-create-helper request-create-field-wide" key="travel-range">
        Planned duration: {formatDayCount(rangeDays)}
      </p>,
    );
  }

  if (kind === 'compensatory' && rangeDays > 0) {
    helperLines.push(
      <p className="request-create-helper request-create-field-wide" key="comp-range">
        Inclusive period: {formatDayCount(rangeDays)}
      </p>,
    );
  }

  if (
    kind === 'passSlip' &&
    formValues.passDate &&
    (formValues.departureTime || formValues.timeReturned)
  ) {
    helperLines.push(
      <p className="request-create-helper request-create-field-wide" key="schedule">
        Schedule: {formatDisplayDate(formValues.passDate)} |{' '}
        {formatTimeRange(formatDisplayTime, formValues.departureTime, formValues.timeReturned)}
      </p>,
    );
  }

  return helperLines;
}

function renderDetailContent(
  kind,
  selectedItem,
  formatDayCount,
  formatDisplayDate,
  formatDisplayTime,
  variant,
) {
  if (kind === 'travelOrder') {
    return (
      <>
        <RequestDetailGrid>
          <RequestDetailItem
            detail={selectedItem.employee_name}
            label="Employee"
            meta={`${selectedItem.division} - ${selectedItem.designation}`}
          />
          <RequestDetailItem
            detail={selectedItem.destination}
            label="Destination"
            meta={selectedItem.employee_code || 'No employee code'}
          />
          <RequestDetailItem
            detail={`${formatDisplayDate(selectedItem.start_date)} to ${formatDisplayDate(selectedItem.end_date)}`}
            label="Travel Dates"
            meta={formatDayCount(selectedItem.travel_days)}
          />
          <RequestDetailItem
            detail={selectedItem.status_label}
            label="Status"
            meta={formatFiledOnLabel(selectedItem.created_at)}
          />
        </RequestDetailGrid>

        <RequestDetailSection label="Purpose">
          {selectedItem.purpose || 'No purpose provided.'}
        </RequestDetailSection>

        <RequestDetailSection label="Assistance or Labor Allowed">
          {selectedItem.assistance_or_labor_allowed || 'No assistance or labor set.'}
        </RequestDetailSection>

        <RequestDetailSection label="Appropriations">
          {selectedItem.appropriations || 'No appropriations set.'}
        </RequestDetailSection>

        <RequestDetailSection label="Remarks">
          {selectedItem.remarks || 'No remarks provided.'}
        </RequestDetailSection>
      </>
    );
  }

  if (kind === 'passSlip') {
    return (
      <>
        <RequestDetailGrid>
          <RequestDetailItem
            detail={selectedItem.employee_name}
            label="Employee"
            meta={`${selectedItem.division} - ${selectedItem.designation}`}
          />
          <RequestDetailItem
            detail={selectedItem.destination}
            label="Destination"
            meta={selectedItem.employee_code || 'No employee code'}
          />
          <RequestDetailItem
            detail={formatDisplayDate(selectedItem.pass_date)}
            label="Pass Date"
            meta="Official date of travel"
          />
          <RequestDetailItem
            detail={formatTimeRange(
              formatDisplayTime,
              selectedItem.departure_time,
              selectedItem.time_returned,
            )}
            label="Time Schedule"
            meta="Departure to return"
          />
          <RequestDetailItem
            detail={selectedItem.status_label}
            label="Status"
            meta={formatFiledOnLabel(selectedItem.created_at)}
          />
        </RequestDetailGrid>

        <RequestDetailSection label="Purpose">
          {selectedItem.purpose || 'No purpose provided.'}
        </RequestDetailSection>
      </>
    );
  }

  if (kind === 'compensatory') {
    return (
      <RequestDetailGrid>
        <RequestDetailItem
          detail={selectedItem.employee_name}
          label="Employee"
          meta={`${selectedItem.division} - ${selectedItem.designation}`}
        />
        <RequestDetailItem
          detail={selectedItem.hours_applied}
          label="Hours Applied"
          meta={selectedItem.employee_code || 'No employee code'}
        />
        <RequestDetailItem
          detail={`${formatDisplayDate(selectedItem.start_date)} to ${formatDisplayDate(selectedItem.end_date)}`}
          label="Inclusive Dates"
          meta={formatDayCount(selectedItem.inclusive_days)}
        />
        <RequestDetailItem
          detail={selectedItem.status_label}
          label="Status"
          meta={formatFiledOnLabel(selectedItem.created_at)}
        />
      </RequestDetailGrid>
    );
  }

  if (variant === 'review') {
    return (
      <>
        <RequestDetailGrid>
          <RequestDetailItem
            detail={selectedItem.employee_name}
            label="Employee"
            meta={selectedItem.employee_email}
          />
          <RequestDetailItem
            detail={selectedItem.division}
            label="Division"
            meta={selectedItem.designation}
          />
          <RequestDetailItem
            detail={selectedItem.leave_type}
            label="Leave Type"
            meta={formatDayCount(selectedItem.requested_days)}
          />
          <RequestDetailItem
            detail={`${formatDisplayDate(selectedItem.start_date)} to ${formatDisplayDate(selectedItem.end_date)}`}
            label="Leave Dates"
            meta={formatFiledOnLabel(selectedItem.created_at)}
          />
        </RequestDetailGrid>

        <RequestDetailSection label="Reason">
          {selectedItem.reason || 'No reason provided.'}
        </RequestDetailSection>
      </>
    );
  }

  const approvalSummary = formatApprovalSummary(selectedItem, formatDayCount);

  return (
    <>
      <RequestDetailGrid>
        <RequestDetailItem
          detail={selectedItem.employee_name}
          label="Employee"
          meta={selectedItem.employee_email}
        />
        <RequestDetailItem
          detail={selectedItem.division}
          label="Division"
          meta={selectedItem.designation}
        />
        <RequestDetailItem
          detail={selectedItem.leave_type}
          label="Leave Type"
          meta={formatDayCount(selectedItem.requested_days)}
        />
        <RequestDetailItem
          detail={selectedItem.status_label}
          label="Status"
          meta={formatFiledOnLabel(selectedItem.created_at)}
        />
        <RequestDetailItem
          detail={`${formatDisplayDate(selectedItem.start_date)} to ${formatDisplayDate(selectedItem.end_date)}`}
          label="Leave Dates"
          meta="Inclusive date range"
        />
      </RequestDetailGrid>

      <RequestDetailSection label="Reason">
        {selectedItem.reason || 'No reason provided.'}
      </RequestDetailSection>

      {approvalSummary ? (
        <RequestDetailSection label="Decision Summary">{approvalSummary}</RequestDetailSection>
      ) : null}

      {selectedItem.decision_note ? (
        <RequestDetailSection label="Decision Note">
          {selectedItem.decision_note}
        </RequestDetailSection>
      ) : null}
    </>
  );
}

function renderLeaveReviewFields(
  decisionDisabled,
  decisionForm,
  isSaving,
  onChange,
  payTypeOptions,
) {
  return (
    <>
      <div className="request-review-form-grid">
        <label className="request-form-field" htmlFor="review-pay-type">
          <span>Approval pay type</span>
          <select
            disabled={decisionDisabled || isSaving}
            id="review-pay-type"
            name="approvalPayType"
            onChange={onChange}
            value={decisionForm.approvalPayType}
          >
            {payTypeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <label className="request-form-field" htmlFor="review-days-with-pay">
          <span>Approved days with pay</span>
          <input
            disabled={decisionDisabled || isSaving}
            id="review-days-with-pay"
            min="0"
            name="approvedDaysWithPay"
            onChange={onChange}
            step="0.01"
            type="number"
            value={decisionForm.approvedDaysWithPay}
          />
        </label>

        <label className="request-form-field" htmlFor="review-days-without-pay">
          <span>Approved days without pay</span>
          <input
            disabled={decisionDisabled || isSaving}
            id="review-days-without-pay"
            min="0"
            name="approvedDaysWithoutPay"
            onChange={onChange}
            step="0.01"
            type="number"
            value={decisionForm.approvedDaysWithoutPay}
          />
        </label>
      </div>

      <label className="request-form-field request-form-field-wide" htmlFor="review-decision-note">
        <span>Decision note</span>
        <textarea
          disabled={decisionDisabled || isSaving}
          id="review-decision-note"
          name="decisionNote"
          onChange={onChange}
          placeholder="Add notes for the employee about this decision."
          rows={4}
          value={decisionForm.decisionNote}
        />
      </label>
    </>
  );
}

export default function Modal({
  activeLeaveTypes = [],
  createError = '',
  createKicker,
  createSubmitLabel,
  createTitle,
  decisionDisabled = false,
  decisionDisabledMessage = '',
  decisionForm = {
    approvalPayType: 'With Pay',
    approvedDaysWithPay: '',
    approvedDaysWithoutPay: '0',
    decisionNote: '',
  },
  employeeOptions = [],
  errorMessage = '',
  formValues = {},
  formatDayCount = defaultFormatDayCount,
  formatDisplayDate = defaultFormatDisplayDate,
  formatDisplayTime = defaultFormatDisplayTime,
  isOpen = false,
  isSaving = false,
  kind = 'leave',
  onApprove,
  onCancel,
  onChange,
  onClose,
  onReject,
  onSubmit,
  onViewForm,
  payTypeOptions = [],
  rangeDays = 0,
  selectedEmployee = null,
  selectedItem = null,
  showEmployeeSelection = true,
  statusApproved,
  statusPending = 1,
  statusRejected,
  variant,
}) {
  const createMeta = DEFAULT_CREATE_META[kind] || DEFAULT_CREATE_META.leave;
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
  const formButtonLabel = (() => {
    if (kind === 'travelOrder') {
      return 'View Travel Order';
    }

    if (kind === 'compensatory') {
      return 'View CTO Form';
    }

    if (kind === 'passSlip') {
      return 'View Pass Slip';
    }

    return 'View Leave Form';
  })();

  if (variant === 'create') {
    if (!isOpen) {
      return null;
    }

    return (
      <div className="user-modal-backdrop request-modal-backdrop">
        <div className="user-modal request-create-modal">
          <RequestModalHeader
            kicker={createKicker || createMeta.kicker}
            onClose={onClose}
            title={createTitle || createMeta.title}
          />

          <form className="user-modal-form request-create-form" onSubmit={onSubmit}>
            {renderCreateFields(kind, {
              activeLeaveTypes,
              employeeOptions,
              formValues,
              onChange,
              showEmployeeSelection,
            })}

            {renderCreateHelpers(
              kind,
              selectedEmployee,
              rangeDays,
              createError,
              formValues,
              formatDayCount,
              formatDisplayDate,
              formatDisplayTime,
            )}

            <div className="request-create-actions request-create-field-wide">
              <button className="request-create-submit" disabled={isSaving} type="submit">
                {isSaving ? 'Saving...' : createSubmitLabel || createMeta.submitLabel}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (!selectedItem) {
    return null;
  }

  const isViewOnly = variant === 'view';
  const canCancel = Number(selectedItem.status) === statusPending;
  const headerKicker = (() => {
    if (kind === 'travelOrder') {
      return isViewOnly ? 'Travel Order Details' : 'Travel Order Review';
    }

    if (kind === 'passSlip') {
      return isViewOnly ? 'Pass Slip Details' : 'Pass Slip Review';
    }

    if (kind === 'compensatory') {
      return isViewOnly ? 'Compensatory Details' : 'Compensatory Review';
    }

    return isViewOnly ? 'Leave Request Details' : 'Leave Review';
  })();

  return (
    <div className="user-modal-backdrop request-modal-backdrop">
      <div className="user-modal request-review-modal">
        <RequestModalHeader
          kicker={headerKicker}
          onClose={onClose}
          title={selectedItem.request_code}
        />

        {renderDetailContent(
          kind,
          selectedItem,
          formatDayCount,
          formatDisplayDate,
          formatDisplayTime,
          variant,
        )}

        {kind === 'leave' && !isViewOnly
          ? renderLeaveReviewFields(
              decisionDisabled,
              decisionForm,
              isSaving,
              onChange,
              payTypeOptions,
            )
          : null}

        {errorMessage ? <p className="auth-error request-message">{errorMessage}</p> : null}
        {decisionDisabledMessage ? (
          <p className="auth-error request-message">{decisionDisabledMessage}</p>
        ) : null}

        <RequestModalActionRow>
          {canViewForm ? (
            <button
              className="request-review-button request-view-form-button"
              onClick={() => onViewForm(selectedItem)}
              title={formButtonTitle}
              type="button"
            >
              <FileText size={15} strokeWidth={2.2} />
              <span>{formButtonLabel}</span>
            </button>
          ) : null}

          <button
            className="user-modal-secondary"
            disabled={isSaving}
            onClick={onClose}
            type="button"
          >
            Close
          </button>

          {isViewOnly ? (
            canCancel ? (
              <button
                className="request-action-button request-action-cancel"
                disabled={isSaving}
                onClick={() => onCancel?.(selectedItem)}
                type="button"
              >
                {isSaving ? 'Saving...' : 'Cancel Request'}
              </button>
            ) : null
          ) : (
            <>
              <button
                className="request-review-decline"
                disabled={isSaving || decisionDisabled}
                onClick={() => onReject(statusRejected)}
                type="button"
              >
                {isSaving ? 'Saving...' : 'Reject'}
              </button>

              <button
                className="user-management-add request-review-approve"
                disabled={isSaving || decisionDisabled}
                onClick={() => onApprove(statusApproved)}
                type="button"
              >
                {isSaving ? 'Saving...' : 'Approve'}
              </button>
            </>
          )}
        </RequestModalActionRow>
      </div>
    </div>
  );
}
