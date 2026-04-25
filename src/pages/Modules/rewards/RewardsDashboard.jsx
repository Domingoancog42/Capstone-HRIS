import React, { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  FileBadge2,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { fetchRewardSummary } from '../../../services/rewardService';

function SummaryCard({ icon: Icon, label, note, value }) {
  return (
    <article className="dashboard-card rewards-summary-stat">
      <div className="rewards-summary-stat-head">
        <span className="rewards-summary-stat-icon">
          <Icon size={18} strokeWidth={2.2} />
        </span>
        <p className="dashboard-card-label">{label}</p>
      </div>
      <h3>{value}</h3>
      <p>{note}</p>
    </article>
  );
}

export default function RewardsDashboard({ onNavigate }) {
  const [summary, setSummary] = useState({
    monthlyRecognitionCount: 0,
    topRecognizedEmployees: [],
    totalCertificatesGenerated: 0,
    totalRewards: 0,
  });

  useEffect(() => {
    let isMounted = true;

    const loadDashboardData = async () => {
      const nextSummary = await fetchRewardSummary();

      if (!isMounted) {
        return;
      }

      setSummary(nextSummary);
    };

    void loadDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  const cards = [
    {
      icon: Award,
      label: 'Total Rewards',
      note: 'Draft and published recognitions tracked in the module.',
      value: summary.totalRewards,
    },
    {
      icon: FileBadge2,
      label: 'Certificates Generated',
      note: 'Employee certificates attached to reward records.',
      value: summary.totalCertificatesGenerated,
    },
    {
      icon: Users,
      label: 'Top Recognized Employees',
      note:
        summary.topRecognizedEmployees.length > 0
          ? summary.topRecognizedEmployees
              .map((employee) => `${employee.employeeName} (${employee.count})`)
              .join(', ')
          : 'No published recognitions yet.',
      value: summary.topRecognizedEmployees.length,
    },
    {
      icon: Sparkles,
      label: 'Monthly Recognition Count',
      note: 'Published recognitions created this month.',
      value: summary.monthlyRecognitionCount,
    },
  ];

  return (
    <section className="rewards-dashboard-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Rewards</p>
          <h2>Rewards dashboard</h2>
        </div>
      </div>
      <section className="rewards-summary-grid">
        {cards.map((card) => (
          <SummaryCard {...card} key={card.label} />
        ))}
      </section>

      <section className="rewards-quick-grid">
        <button
          className="dashboard-card rewards-quick-card"
          onClick={() => onNavigate?.('create')}
          type="button"
        >
          <span className="rewards-quick-icon">
            <BadgeCheck size={20} strokeWidth={2.2} />
          </span>
          <strong>Create Reward</strong>
          <p>Launch the reward form and prepare certificate-ready details.</p>
        </button>

        <button
          className="dashboard-card rewards-quick-card"
          onClick={() => onNavigate?.('designer')}
          type="button"
        >
          <span className="rewards-quick-icon">
            <FileBadge2 size={20} strokeWidth={2.2} />
          </span>
          <strong>Open Certificate Designer</strong>
          <p>Build reusable JSON-based certificate templates with placeholders.</p>
        </button>

        <button
          className="dashboard-card rewards-quick-card"
          onClick={() => onNavigate?.('feed')}
          type="button"
        >
          <span className="rewards-quick-icon">
            <Star size={20} strokeWidth={2.2} />
          </span>
          <strong>View Recognition Feed</strong>
          <p>Review published employee recognitions and certificate previews.</p>
        </button>
      </section>
    </section>
  );
}
