import React from 'react';
import {
  ClipboardList,
  Clock3,
  FileText,
  Plane,
} from 'lucide-react';
import RequestProfileStrip from './RequestProfileStrip';
import { RequestFormShell } from './RequestTheme';

const FORM_META = {
  compensatory: {
    icon: Clock3,
    kicker: 'Compensatory Form',
    title: 'Request compensatory time off',
  },
  leave: {
    icon: ClipboardList,
    kicker: 'Leave Form',
    title: 'Request leave',
  },
  passSlip: {
    icon: FileText,
    kicker: 'Pass Slip Form',
    title: 'Request pass slip',
  },
  travelOrder: {
    icon: Plane,
    kicker: 'Travel Order Form',
    title: 'Request travel order',
  },
};

function renderFields(kind, activeLeaveTypes, formValues, onChange) {
  if (kind === 'travelOrder') {
    return (
      <>
        <label className="request-form-field" htmlFor="travel-order-destination">
          <span>Destination</span>
          <input
            id="travel-order-destination"
            name="destination"
            onChange={onChange}
            placeholder="Enter destination"
            value={formValues.destination}
          />
        </label>

        <label className="request-form-field" htmlFor="travel-order-purpose">
          <span>Purpose</span>
          <input
            id="travel-order-purpose"
            name="purpose"
            onChange={onChange}
            placeholder="Enter purpose"
            value={formValues.purpose}
          />
        </label>

        <label className="request-form-field" htmlFor="travel-order-start-date">
          <span>Start date</span>
          <input
            id="travel-order-start-date"
            name="startDate"
            onChange={onChange}
            type="date"
            value={formValues.startDate}
          />
        </label>

        <label className="request-form-field" htmlFor="travel-order-end-date">
          <span>End date</span>
          <input
            id="travel-order-end-date"
            min={formValues.startDate || undefined}
            name="endDate"
            onChange={onChange}
            type="date"
            value={formValues.endDate}
          />
        </label>

        <label className="request-form-field" htmlFor="travel-order-assistance">
          <span>Assistance or labor allowed</span>
          <input
            id="travel-order-assistance"
            name="assistanceOrLaborAllowed"
            onChange={onChange}
            placeholder="Enter assistance details"
            value={formValues.assistanceOrLaborAllowed}
          />
        </label>

        <label
          className="request-form-field request-form-field-wide"
          htmlFor="travel-order-appropriations"
        >
          <span>Appropriations</span>
          <input
            id="travel-order-appropriations"
            name="appropriations"
            onChange={onChange}
            placeholder="Enter appropriations"
            value={formValues.appropriations}
          />
        </label>

        <label
          className="request-form-field request-form-field-wide"
          htmlFor="travel-order-remarks"
        >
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
        <label className="request-form-field" htmlFor="pass-slip-request-date">
          <span>Pass date</span>
          <input
            id="pass-slip-request-date"
            name="passDate"
            onChange={onChange}
            type="date"
            value={formValues.passDate}
          />
        </label>

        <label className="request-form-field" htmlFor="pass-slip-request-departure">
          <span>Departure time</span>
          <input
            id="pass-slip-request-departure"
            name="departureTime"
            onChange={onChange}
            type="time"
            value={formValues.departureTime}
          />
        </label>

        <label className="request-form-field" htmlFor="pass-slip-request-returned">
          <span>Time returned</span>
          <input
            id="pass-slip-request-returned"
            min={formValues.departureTime || undefined}
            name="timeReturned"
            onChange={onChange}
            type="time"
            value={formValues.timeReturned}
          />
        </label>

        <label
          className="request-form-field request-form-field-wide"
          htmlFor="pass-slip-request-destination"
        >
          <span>Destination</span>
          <input
            id="pass-slip-request-destination"
            name="destination"
            onChange={onChange}
            placeholder="Enter destination"
            value={formValues.destination}
          />
        </label>

        <label
          className="request-form-field request-form-field-wide"
          htmlFor="pass-slip-request-purpose"
        >
          <span>Purpose</span>
          <textarea
            id="pass-slip-request-purpose"
            name="purpose"
            onChange={onChange}
            placeholder="Add the reason for this pass slip."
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
        <label className="request-form-field" htmlFor="comp-request-hours">
          <span>Number of hours applied for</span>
          <input
            id="comp-request-hours"
            inputMode="decimal"
            min="0.01"
            name="hoursApplied"
            onChange={onChange}
            placeholder="e.g. 4"
            step="0.01"
            type="number"
            value={formValues.hoursApplied}
          />
        </label>

        <label className="request-form-field" htmlFor="comp-request-start-date">
          <span>Start date</span>
          <input
            id="comp-request-start-date"
            name="startDate"
            onChange={onChange}
            type="date"
            value={formValues.startDate}
          />
        </label>

        <label className="request-form-field" htmlFor="comp-request-end-date">
          <span>End date</span>
          <input
            id="comp-request-end-date"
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
      <label className="request-form-field" htmlFor="employee-leave-type">
        <span>Leave type</span>
        <select
          disabled={activeLeaveTypes.length === 0}
          id="employee-leave-type"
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

      <label className="request-form-field" htmlFor="employee-start-date">
        <span>Start date</span>
        <input
          id="employee-start-date"
          name="startDate"
          onChange={onChange}
          type="date"
          value={formValues.startDate}
        />
      </label>

      <label className="request-form-field" htmlFor="employee-end-date">
        <span>End date</span>
        <input
          id="employee-end-date"
          min={formValues.startDate || undefined}
          name="endDate"
          onChange={onChange}
          type="date"
          value={formValues.endDate}
        />
      </label>

      <label
        className="request-form-field request-form-field-wide"
        htmlFor="employee-request-reason"
      >
        <span>Reason</span>
        <textarea
          id="employee-request-reason"
          name="reason"
          onChange={onChange}
          placeholder="Add a short explanation for this leave request."
          rows={5}
          value={formValues.reason}
        />
      </label>
    </>
  );
}

export default function Form({
  activeLeaveTypes = [],
  employeeContext,
  formValues,
  isSubmitDisabled,
  isSubmitting,
  kind = 'leave',
  onChange,
  onSubmit,
}) {
  const meta = FORM_META[kind] || FORM_META.leave;
  const Icon = meta.icon;

  return (
    <RequestFormShell
      employeeStrip={<RequestProfileStrip employeeContext={employeeContext} />}
      icon={<Icon size={18} strokeWidth={2.2} />}
      kicker={meta.kicker}
      title={meta.title}
    >
      <form className="request-form" onSubmit={onSubmit}>
        {renderFields(kind, activeLeaveTypes, formValues, onChange)}

        <div className="request-form-actions">
          <button className="user-management-add" disabled={isSubmitDisabled} type="submit">
            <Icon size={16} strokeWidth={2.2} />
            <span>{isSubmitting ? 'Submitting...' : 'Submit Request'}</span>
          </button>
        </div>
      </form>
    </RequestFormShell>
  );
}

