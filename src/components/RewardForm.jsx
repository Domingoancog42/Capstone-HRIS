import React from 'react';
import { Award, FileBadge2, Gift, Sparkles } from 'lucide-react';

const REWARD_TYPES = [
  {
    description: 'Attach a dynamic recognition certificate to the reward.',
    icon: FileBadge2,
    value: 'Certificate',
  },
  {
    description: 'Record a cash or non-cash bonus award.',
    icon: Gift,
    value: 'Bonus',
  },
  {
    description: 'Publish a badge-based recognition highlight.',
    icon: Sparkles,
    value: 'Badge',
  },
];

export default function RewardForm({
  employees = [],
  formData,
  isSaving = false,
  onChange,
  onGenerateCertificate,
  onSubmit,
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
            <label className="rewards-form-field" htmlFor="reward-title">
              <span>Reward Title</span>
              <input
                id="reward-title"
                name="reward_title"
                onChange={onChange}
                placeholder="Employee of the Month"
                required
                type="text"
                value={formData.reward_title}
              />
            </label>

            <label className="rewards-form-field" htmlFor="reward-category">
              <span>Category</span>
              <input
                id="reward-category"
                name="category"
                onChange={onChange}
                placeholder="Leadership, Service, Innovation"
                required
                type="text"
                value={formData.category}
              />
            </label>

            <label className="rewards-form-field rewards-form-field-wide" htmlFor="reward-description">
              <span>Description</span>
              <textarea
                id="reward-description"
                name="description"
                onChange={onChange}
                placeholder="Describe the contribution or accomplishment being recognized."
                required
                rows={5}
                value={formData.description}
              />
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
                <option value="">Select employee</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.full_name} ({employee.designation})
                  </option>
                ))}
              </select>
            </label>

            <label className="rewards-form-field" htmlFor="reward-award-date">
              <span>Award Date</span>
              <input
                id="reward-award-date"
                name="award_date"
                onChange={onChange}
                required
                type="date"
                value={formData.award_date}
              />
            </label>
          </div>

          <div className="rewards-type-grid">
            {REWARD_TYPES.map(({ description, icon: Icon, value }) => (
              <label
                className={`rewards-type-card${
                  formData.reward_type === value ? ' is-active' : ''
                }`}
                key={value}
              >
                <input
                  checked={formData.reward_type === value}
                  name="reward_type"
                  onChange={onChange}
                  type="radio"
                  value={value}
                />
                <span className="rewards-type-icon">
                  <Icon size={18} strokeWidth={2.2} />
                </span>
                <strong>{value}</strong>
                <p>{description}</p>
              </label>
            ))}
          </div>

          <div className="rewards-form-actions">
            <button
              className="rewards-secondary-action"
              onClick={onGenerateCertificate}
              type="button"
            >
              <Award size={16} strokeWidth={2.2} />
              <span>Generate Certificate</span>
            </button>

            <button className="rewards-primary-action" disabled={isSaving} type="submit">
              {isSaving ? 'Publishing...' : 'Publish Reward'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
