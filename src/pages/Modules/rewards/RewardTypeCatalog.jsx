import React, { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  Award,
  Medal,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  createRewardType,
  deleteRewardType,
  fetchRewardTypes,
  updateRewardType,
} from '../../../services/rewardService';

const CREDIT_TYPE_OPTIONS = ['Bonus', 'Performance', 'Incentive', 'Recognition', 'Milestone'];

const ICON_OPTIONS = [
  { icon: Trophy, value: 'Trophy' },
  { icon: Medal, value: 'Medal' },
  { icon: Award, value: 'Award' },
  { icon: Star, value: 'Star' },
  { icon: Sparkles, value: 'Sparkles' },
];

const COLOR_OPTIONS = [
  {
    accent: '#d4a017',
    border: '#f1d38e',
    soft: 'rgba(212, 160, 23, 0.12)',
    strong: '#7d5f12',
    value: 'Gold',
  },
  {
    accent: '#2563eb',
    border: '#9cc0ff',
    soft: 'rgba(37, 99, 235, 0.12)',
    strong: '#1d4ed8',
    value: 'Blue',
  },
  {
    accent: '#059669',
    border: '#9fe5c7',
    soft: 'rgba(5, 150, 105, 0.12)',
    strong: '#047857',
    value: 'Emerald',
  },
  {
    accent: '#e11d48',
    border: '#f8b1c1',
    soft: 'rgba(225, 29, 72, 0.12)',
    strong: '#be123c',
    value: 'Rose',
  },
  {
    accent: '#7c3aed',
    border: '#ccb4ff',
    soft: 'rgba(124, 58, 237, 0.12)',
    strong: '#6d28d9',
    value: 'Violet',
  },
];

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  maximumFractionDigits: 0,
  style: 'currency',
});

function createInitialFormState() {
  return {
    color: 'Gold',
    credit_amount: '1000',
    credit_type: 'Bonus',
    description: '',
    icon: 'Trophy',
    is_active: true,
    reward_name: '',
  };
}

function createSuccessToast(title) {
  return Swal.fire({
    icon: 'success',
    position: 'top-end',
    padding: '0.75rem 1rem',
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true,
    toast: true,
    title,
    width: '21rem',
  });
}

function getColorOption(colorValue) {
  return COLOR_OPTIONS.find((option) => option.value === colorValue) ?? COLOR_OPTIONS[0];
}

function getIconOption(iconValue) {
  return ICON_OPTIONS.find((option) => option.value === iconValue) ?? ICON_OPTIONS[0];
}

function getRewardTypeCardStyle(colorValue) {
  const selectedColor = getColorOption(colorValue);

  return {
    '--reward-type-accent': selectedColor.accent,
    '--reward-type-border': selectedColor.border,
    '--reward-type-soft': selectedColor.soft,
    '--reward-type-strong': selectedColor.strong,
  };
}

function toFormState(rewardType) {
  return {
    color: rewardType.color || 'Gold',
    credit_amount: String(rewardType.credit_amount ?? '1000'),
    credit_type: rewardType.credit_type || 'Bonus',
    description: rewardType.description || '',
    icon: rewardType.icon || 'Trophy',
    is_active: Boolean(rewardType.is_active),
    reward_name: rewardType.reward_name || '',
  };
}

export default function RewardTypeCatalog() {
  const [editingRewardType, setEditingRewardType] = useState(null);
  const [formData, setFormData] = useState(createInitialFormState);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [rewardTypes, setRewardTypes] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const loadRewardTypes = async () => {
      setIsLoading(true);

      try {
        const nextRewardTypes = await fetchRewardTypes();

        if (isMounted) {
          setRewardTypes(nextRewardTypes);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadRewardTypes();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isModalOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setEditingRewardType(null);
        setFormData(createInitialFormState());
        setIsModalOpen(false);
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen]);

  const activeRewardTypeCount = rewardTypes.filter((rewardType) => rewardType.is_active).length;

  const handleCloseModal = () => {
    setEditingRewardType(null);
    setFormData(createInitialFormState());
    setIsModalOpen(false);
  };

  const handleOpenCreate = () => {
    setEditingRewardType(null);
    setFormData(createInitialFormState());
    setIsModalOpen(true);
  };

  const handleOpenEdit = (rewardType) => {
    setEditingRewardType(rewardType);
    setFormData(toFormState(rewardType));
    setIsModalOpen(true);
  };

  const handleChange = (event) => {
    const { name, type, checked, value } = event.target;

    setFormData((currentFormData) => ({
      ...currentFormData,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedRewardName = formData.reward_name.trim();
    const trimmedDescription = formData.description.trim();
    const creditAmount = Number(formData.credit_amount);

    if (!trimmedRewardName) {
      await Swal.fire({
        icon: 'warning',
        text: 'Reward name is required.',
        title: 'Incomplete form',
      });
      return;
    }

    if (!Number.isFinite(creditAmount) || creditAmount < 0) {
      await Swal.fire({
        icon: 'warning',
        text: 'Credit amount must be a valid value of 0 or higher.',
        title: 'Invalid credit amount',
      });
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        ...formData,
        credit_amount: creditAmount,
        description: trimmedDescription,
        reward_name: trimmedRewardName,
      };
      let savedRewardType = null;

      if (editingRewardType) {
        savedRewardType = await updateRewardType(editingRewardType.id, payload);
      } else {
        savedRewardType = await createRewardType(payload);
      }

      if (savedRewardType) {
        setRewardTypes((currentRewardTypes) => {
          if (editingRewardType) {
            return currentRewardTypes.map((rewardType) =>
              rewardType.id === savedRewardType.id ? savedRewardType : rewardType,
            );
          }

          return [savedRewardType, ...currentRewardTypes];
        });
      }

      handleCloseModal();
      await createSuccessToast(
        editingRewardType ? 'Reward type updated successfully.' : 'Reward type added successfully.',
      );
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to save this reward type right now.',
        title: 'Save failed',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (rewardType) => {
    const result = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonText: 'Delete',
      icon: 'warning',
      reverseButtons: true,
      showCancelButton: true,
      text: `${rewardType.reward_name} will be removed from the reward catalog.`,
      title: 'Delete reward type?',
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      const isDeleted = await deleteRewardType(rewardType.id);

      if (isDeleted) {
        setRewardTypes((currentRewardTypes) =>
          currentRewardTypes.filter((item) => item.id !== rewardType.id),
        );
        await createSuccessToast('Reward type removed.');
      }
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to delete this reward type right now.',
        title: 'Delete failed',
      });
    }
  };

  const handleToggleActive = async (rewardType) => {
    try {
      const updatedRewardType = await updateRewardType(rewardType.id, {
        is_active: !rewardType.is_active,
      });

      if (updatedRewardType) {
        setRewardTypes((currentRewardTypes) =>
          currentRewardTypes.map((item) =>
            item.id === updatedRewardType.id ? updatedRewardType : item,
          ),
        );
      }
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to update the active state right now.',
        title: 'Update failed',
      });
    }
  };

  return (
    <section className="rewards-form-shell reward-type-page">
      <div className="dashboard-section-header reward-type-page-header">
        <div>
          <p className="dashboard-section-kicker">Rewards</p>
          <h2>Reward catalog</h2>
          <p className="reward-type-page-meta">
            {rewardTypes.length} reward types configured / {activeRewardTypeCount} active
          </p>
        </div>

        <div className="reward-type-page-actions">
          <button className="rewards-primary-action" onClick={handleOpenCreate} type="button">
            <Plus size={16} strokeWidth={2.2} />
            <span>Add Reward Type</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <article className="rewards-feed-empty reward-type-empty-state">
          <p>Loading reward catalog...</p>
        </article>
      ) : rewardTypes.length === 0 ? (
        <article className="rewards-feed-empty reward-type-empty-state">
          <h3>No reward types yet</h3>
          <p>Create your first reward type to start building the recognition catalog.</p>
          <button className="rewards-primary-action" onClick={handleOpenCreate} type="button">
            <Plus size={16} strokeWidth={2.2} />
            <span>Add Reward Type</span>
          </button>
        </article>
      ) : (
        <div className="reward-type-grid">
          {rewardTypes.map((rewardType) => {
            const Icon = getIconOption(rewardType.icon).icon;

            return (
              <article
                className={`reward-type-card${rewardType.is_active ? '' : ' is-inactive'}`}
                key={rewardType.id}
                style={getRewardTypeCardStyle(rewardType.color)}
              >
                <div className="rewards-card-head">
                  <span className="reward-type-card-icon">
                    <Icon size={18} strokeWidth={2.2} />
                  </span>

                  <div className="reward-type-card-actions">
                    <button
                      aria-label={`Edit ${rewardType.reward_name}`}
                      className="rewards-icon-action"
                      onClick={() => handleOpenEdit(rewardType)}
                      type="button"
                    >
                      <Pencil size={15} strokeWidth={2.2} />
                    </button>

                    <button
                      aria-label={`Delete ${rewardType.reward_name}`}
                      className="rewards-icon-action reward-type-delete-action"
                      onClick={() => handleDelete(rewardType)}
                      type="button"
                    >
                      <Trash2 size={15} strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                <div className="reward-type-card-copy">
                  <strong>{rewardType.reward_name}</strong>
                  <p>{rewardType.description}</p>
                </div>

                <div className="reward-type-card-meta">
                  <span className="reward-type-card-pill">{rewardType.credit_type}</span>
                  <span
                    className={`reward-type-card-status${
                      rewardType.is_active ? ' is-active' : ''
                    }`}
                  >
                    {rewardType.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <div className="reward-type-card-footer">
                  <div className="reward-type-card-credit">
                    <span>Credit Amount</span>
                    <strong>{currencyFormatter.format(rewardType.credit_amount || 0)}</strong>
                  </div>

                  <button
                    aria-checked={rewardType.is_active}
                    className={`reward-type-switch${rewardType.is_active ? ' is-active' : ''}`}
                    onClick={() => handleToggleActive(rewardType)}
                    role="switch"
                    title={rewardType.is_active ? 'Set as inactive' : 'Set as active'}
                    type="button"
                  >
                    <span className="reward-type-switch-thumb" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {isModalOpen ? (
        <div
          className="reward-type-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              handleCloseModal();
            }
          }}
          role="presentation"
        >
          <div
            aria-labelledby="reward-type-modal-title"
            aria-modal="true"
            className="reward-type-modal"
            role="dialog"
          >
            <div className="rewards-preview-modal-header">
              <h3 id="reward-type-modal-title">
                {editingRewardType ? 'Edit Reward Type' : 'Add New Reward Type'}
              </h3>

              <button
                aria-label="Close reward type modal"
                className="rewards-preview-modal-close"
                onClick={handleCloseModal}
                type="button"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            </div>

            <form className="reward-type-modal-form" onSubmit={handleSubmit}>
              <div className="rewards-form-grid">
                <label className="rewards-form-field rewards-form-field-wide" htmlFor="reward-type-name">
                  <span>Reward Name *</span>
                  <input
                    id="reward-type-name"
                    name="reward_name"
                    onChange={handleChange}
                    placeholder="Loyalty Award"
                    required
                    type="text"
                    value={formData.reward_name}
                  />
                </label>

                <label
                  className="rewards-form-field rewards-form-field-wide"
                  htmlFor="reward-type-description"
                >
                  <span>Description</span>
                  <textarea
                    id="reward-type-description"
                    name="description"
                    onChange={handleChange}
                    placeholder="Describe what this reward type recognizes."
                    rows={4}
                    value={formData.description}
                  />
                </label>

                <label className="rewards-form-field" htmlFor="reward-type-credit-amount">
                  <span>Credit Amount (P) *</span>
                  <input
                    id="reward-type-credit-amount"
                    min="0"
                    name="credit_amount"
                    onChange={handleChange}
                    required
                    step="100"
                    type="number"
                    value={formData.credit_amount}
                  />
                </label>

                <label className="rewards-form-field" htmlFor="reward-type-credit-type">
                  <span>Credit Type</span>
                  <select
                    id="reward-type-credit-type"
                    name="credit_type"
                    onChange={handleChange}
                    value={formData.credit_type}
                  >
                    {CREDIT_TYPE_OPTIONS.map((creditType) => (
                      <option key={creditType} value={creditType}>
                        {creditType}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="reward-type-modal-toggle-row">
                <div>
                  <strong>Active</strong>
                  <p>Keep this reward type visible in the recognition catalog.</p>
                </div>

                <button
                  aria-checked={formData.is_active}
                  className={`reward-type-switch${formData.is_active ? ' is-active' : ''}`}
                  onClick={() =>
                    setFormData((currentFormData) => ({
                      ...currentFormData,
                      is_active: !currentFormData.is_active,
                    }))
                  }
                  role="switch"
                  type="button"
                >
                  <span className="reward-type-switch-thumb" />
                </button>
              </div>

              <div className="rewards-form-actions reward-type-modal-actions">
                <button
                  className="rewards-secondary-action"
                  onClick={handleCloseModal}
                  type="button"
                >
                  Cancel
                </button>

                <button className="rewards-primary-action" disabled={isSaving} type="submit">
                  {isSaving
                    ? editingRewardType
                      ? 'Saving...'
                      : 'Adding...'
                    : editingRewardType
                    ? 'Save Changes'
                    : 'Add Reward Type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
