import React from 'react';
import { ImagePlus, X } from 'lucide-react';

export default function RewardForm({
  divisions = [],
  employees = [],
  formData,
  hasUploadedCertificate = false,
  isSaving = false,
  onChange,
  onClearCertificate,
  onCertificateSelect,
  onSubmit,
  rewardTypes = [],
}) {
  return (
    <section className="rewards-form-shell">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Rewards</p>
          <h2>Create reward</h2>
        </div>
      </div>

      <div className="rewards-form-layout">
        <form className="rewards-form-card" onSubmit={onSubmit}>
          <div className="rewards-form-grid">
            <label className="rewards-form-field" htmlFor="reward-division">
              <span>Select Division</span>
              <select
                id="reward-division"
                name="division"
                onChange={onChange}
                required
                value={formData.division}
              >
                <option value="">
                  {divisions.length === 0 ? 'No divisions available' : 'Select division'}
                </option>
                {divisions.map((division) => (
                  <option key={division} value={division}>
                    {division}
                  </option>
                ))}
              </select>
            </label>

            <label className="rewards-form-field" htmlFor="reward-employee">
              <span>Select Employee</span>
              <select
                id="reward-employee"
                name="employee_id"
                onChange={onChange}
                required
                value={formData.employee_id}
              >
                <option value="">
                  {!formData.division
                    ? 'Select division first'
                    : employees.length === 0
                    ? 'No employees available for this division'
                    : 'Select employee'}
                </option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.full_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="rewards-form-field" htmlFor="reward-type">
              <span>Reward Type</span>
              <select
                id="reward-type"
                name="reward_type_id"
                onChange={onChange}
                required
                value={formData.reward_type_id}
              >
                <option value="">
                  {rewardTypes.length === 0 ? 'No reward types available' : 'Select reward type'}
                </option>
                {rewardTypes.map((rewardType) => (
                  <option key={rewardType.id} value={rewardType.id}>
                    {rewardType.reward_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="rewards-form-field rewards-form-field-wide" htmlFor="reward-notes">
              <span>Notes</span>
              <textarea
                id="reward-notes"
                name="notes"
                onChange={onChange}
                placeholder="Add notes about the employee recognition or reward request."
                required
                rows={5}
                value={formData.notes}
              />
            </label>

            <div className="rewards-form-field rewards-form-field-wide">
              <span>Upload Certificate</span>
              <input
                accept="image/*"
                className="rewards-hidden-input"
                id="reward-certificate"
                onChange={onCertificateSelect}
                type="file"
              />

              <div className="reward-upload-actions">
                <label
                  className="rewards-secondary-action reward-upload-trigger"
                  htmlFor="reward-certificate"
                >
                  <ImagePlus size={16} strokeWidth={2.2} />
                  <span>
                    {hasUploadedCertificate ? 'Change Certificate' : 'Upload Certificate'}
                  </span>
                </label>

                {hasUploadedCertificate ? (
                  <button
                    className="rewards-icon-action"
                    onClick={onClearCertificate}
                    type="button"
                  >
                    <X size={16} strokeWidth={2.2} />
                  </button>
                ) : null}
              </div>

              <div className="reward-upload-preview">
                {hasUploadedCertificate ? (
                  <img
                    alt="Uploaded certificate preview"
                    src={formData.certificate_preview_url}
                  />
                ) : (
                  <div className="reward-upload-placeholder">
                    Upload a certificate image to show in the recognition feed.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rewards-form-actions">
            <button className="rewards-primary-action" disabled={isSaving} type="submit">
              {isSaving ? 'Submitting...' : 'Submit Reward'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
