import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  HandCoins,
  Plus,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import { api } from '../../../services/api';

const currencyFormatter = new Intl.NumberFormat('en-PH', {
  currency: 'PHP',
  minimumFractionDigits: 2,
  style: 'currency',
});

const DEDUCTION_CARDS = [
  {
    accentClass: 'is-hdmf',
    icon: Building2,
    key: 'hdmf',
    label: 'HDMF',
    meta: 'PAG-IBIG',
  },
  {
    accentClass: 'is-gsis',
    icon: ShieldCheck,
    key: 'gsis',
    label: 'GSIS',
    meta: 'Government Service Insurance System',
  },
  {
    accentClass: 'is-phic',
    icon: Wallet,
    key: 'phic',
    label: 'PHIC',
    meta: 'PhilHealth',
  },
];

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function formatCurrency(value) {
  return currencyFormatter.format(Number(value) || 0);
}

function DeductionCard({ config, isLoading, rows, onAdd }) {
  const Icon = config.icon;

  return (
    <article className={`payroll-deduction-card ${config.accentClass}`}>
      <div className="payroll-deduction-card-header">
        <div className="payroll-deduction-card-title">
          <span className="payroll-deduction-card-icon">
            <Icon size={18} strokeWidth={2.2} />
          </span>
          <div>
            <p className="dashboard-card-label">{config.meta}</p>
            <h3>{config.label}</h3>
          </div>
        </div>

        <button
          className="user-management-add payroll-deduction-add-button"
          onClick={() => onAdd(config)}
          type="button"
        >
          <Plus size={16} strokeWidth={2.2} />
          Add New
        </button>
      </div>

      <div className="payroll-deduction-list" role="list">
        {isLoading ? (
          <p className="payroll-deduction-empty">Loading deductions.</p>
        ) : rows.length > 0 ? (
          rows.map((row) => (
            <div className="payroll-deduction-list-row" key={`${config.key}-${row.id}`} role="listitem">
              <span>{row.type || 'Premium'}</span>
              <strong>{formatCurrency(row.amount)}</strong>
            </div>
          ))
        ) : (
          <p className="payroll-deduction-empty">No deductions found.</p>
        )}
      </div>
    </article>
  );
}

function AddDeductionModal({
  activeConfig,
  amount,
  isSaving,
  onAmountChange,
  onClose,
  onSubmit,
  deductionName,
  onDeductionNameChange,
}) {
  if (!activeConfig) {
    return null;
  }

  return (
    <div className="user-modal-backdrop payroll-modal-backdrop">
      <form className="user-modal payroll-deduction-modal" onSubmit={onSubmit}>
        <div className="user-modal-header payroll-modal-header">
          <div>
            <p className="dashboard-card-label">Payroll Deductions</p>
            <h3>Add {activeConfig.label}</h3>
          </div>

          <button aria-label="Close deduction form" className="user-modal-close" onClick={onClose} type="button">
            <X size={16} strokeWidth={2.2} />
          </button>
        </div>

        <div className="payroll-deduction-modal-body">
          <label className="user-modal-field" htmlFor="deduction-name">
            <span>Deduction Name</span>
            <input
              id="deduction-name"
              maxLength={100}
              onChange={(event) => onDeductionNameChange(event.target.value)}
              placeholder="Enter deduction name"
              required
              type="text"
              value={deductionName}
            />
          </label>

          <label className="user-modal-field" htmlFor="deduction-amount">
            <span>Amount</span>
            <input
              id="deduction-amount"
              min="0.01"
              onChange={(event) => onAmountChange(event.target.value)}
              placeholder="0.00"
              required
              step="0.01"
              type="number"
              value={amount}
            />
          </label>
        </div>

        <div className="payroll-modal-footer">
          <button className="attendance-action-button" disabled={isSaving} onClick={onClose} type="button">
            Cancel
          </button>
          <button className="user-management-add" disabled={isSaving} type="submit">
            <HandCoins size={16} strokeWidth={2.2} />
            {isSaving ? 'Saving...' : 'Save Deduction'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function DeductionsPage() {
  const [deductions, setDeductions] = useState({
    gsis: [],
    hdmf: [],
    phic: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [activeConfig, setActiveConfig] = useState(null);
  const [deductionName, setDeductionName] = useState('');
  const [amount, setAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadDeductions = useCallback(async () => {
    setIsLoading(true);
    setMessage('');

    try {
      const response = await api.get('/deductions.php');

      setDeductions({
        gsis: Array.isArray(response.data?.deductions?.gsis) ? response.data.deductions.gsis : [],
        hdmf: Array.isArray(response.data?.deductions?.hdmf) ? response.data.deductions.hdmf : [],
        phic: Array.isArray(response.data?.deductions?.phic) ? response.data.deductions.phic : [],
      });
    } catch (error) {
      setMessage(getRequestErrorMessage(error, 'Unable to load deductions right now.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDeductions();
  }, [loadDeductions]);

  const handleOpenAdd = (config) => {
    setActiveConfig(config);
    setDeductionName('');
    setAmount('');
  };

  const handleCloseAdd = () => {
    if (isSaving) {
      return;
    }

    setActiveConfig(null);
    setDeductionName('');
    setAmount('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!activeConfig) {
      return;
    }

    setIsSaving(true);

    try {
      const response = await api.post('/deductions.php', {
        amount,
        category: activeConfig.key,
        type: deductionName,
      });

      setDeductions({
        gsis: Array.isArray(response.data?.deductions?.gsis) ? response.data.deductions.gsis : deductions.gsis,
        hdmf: Array.isArray(response.data?.deductions?.hdmf) ? response.data.deductions.hdmf : deductions.hdmf,
        phic: Array.isArray(response.data?.deductions?.phic) ? response.data.deductions.phic : deductions.phic,
      });
      setActiveConfig(null);
      setDeductionName('');
      setAmount('');

      await Swal.fire({
        confirmButtonColor: '#2563eb',
        icon: 'success',
        title: 'Deduction added',
      });
    } catch (error) {
      await Swal.fire({
        confirmButtonColor: '#b91c1c',
        icon: 'error',
        text: getRequestErrorMessage(error, 'Unable to save deduction right now.'),
        title: 'Deduction not saved',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="payroll-page payroll-deductions-page">
      <div className="dashboard-section-header payroll-admin-header">
        <div>
          <p className="dashboard-section-kicker">Payroll</p>
          <h2>Deductions</h2>
        </div>
      </div>

      {message ? (
        <p className="attendance-feedback attendance-feedback-error user-management-message">{message}</p>
      ) : null}

      <div className="payroll-deductions-grid">
        {DEDUCTION_CARDS.map((config) => (
          <DeductionCard
            config={config}
            isLoading={isLoading}
            key={config.key}
            onAdd={handleOpenAdd}
            rows={isLoading ? [] : deductions[config.key] || []}
          />
        ))}
      </div>

      <AddDeductionModal
        activeConfig={activeConfig}
        amount={amount}
        deductionName={deductionName}
        isSaving={isSaving}
        onDeductionNameChange={setDeductionName}
        onAmountChange={setAmount}
        onClose={handleCloseAdd}
        onSubmit={handleSubmit}
      />
    </section>
  );
}
