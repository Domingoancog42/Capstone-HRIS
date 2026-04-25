import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, KeyRound, LogOut, Menu } from 'lucide-react';
import Swal from 'sweetalert2';
import Breadcrumbs from './Breadcrumbs';
import DarkModeToggle from '../darkmode/darkmodetoggle';
import NotificationBell from '../notification/NotificationBell';
import { getProfilePathForRole } from '../../utils/roles';

function getPasswordExpiryLabel(passwordExpiry) {
  if (!passwordExpiry || typeof passwordExpiry !== 'object') {
    return 'Expiry unavailable';
  }

  if (!passwordExpiry?.enabled) {
    return 'Password expiry off';
  }

  if (passwordExpiry.expired) {
    return 'Password expired';
  }

  if (passwordExpiry.expiresInDays === 0) {
    return 'Expires today';
  }

  if (typeof passwordExpiry.expiresInDays === 'number') {
    return `Expires in ${passwordExpiry.expiresInDays} Day${passwordExpiry.expiresInDays === 1 ? '' : 's'}`;
  }

  return 'Expiry unavailable';
}

export default function Header({
  breadcrumbs = [],
  onLogout,
  onMenuToggle,
  user,
}) {
  const navigate = useNavigate();
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const rawAccountLabel = String(
    user?.username
      || user?.name
      || (typeof user?.email === 'string' ? user.email.split('@')[0] : '')
      || 'User',
  ).trim();
  const accountLabel = rawAccountLabel || 'User';
  const accountSubLabel = String(user?.role || user?.username || 'account')
    .trim()
    .toLowerCase() || 'account';
  const accountInitial = accountLabel.charAt(0).toUpperCase() || 'U';
  const passwordExpiryLabel = getPasswordExpiryLabel(user?.passwordExpiry);
  const isPasswordExpiryAlert = Boolean(user?.passwordExpiry?.enabled);

  useEffect(() => {
    if (!isAccountMenuOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) {
        setIsAccountMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsAccountMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isAccountMenuOpen]);

  const handleLogoutClick = async () => {
    setIsAccountMenuOpen(false);

    if (!onLogout) {
      return;
    }

    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#cb1747',
      confirmButtonText: 'Log out',
      icon: 'question',
      showCancelButton: true,
      text: 'Are you sure you want to log out?',
      title: 'Log out?',
    });

    if (confirmation.isConfirmed) {
      onLogout();
    }
  };

  const handleChangePasswordClick = () => {
    setIsAccountMenuOpen(false);
    navigate(getProfilePathForRole(user?.role), {
      state: {
        openPasswordReset: true,
      },
    });
  };

  return (
    <header className="admin-top-header">
      <div className="admin-top-header-main">
        <button
          aria-label="Toggle sidebar navigation"
          className="admin-top-header-icon admin-top-header-menu"
          onClick={onMenuToggle}
          type="button"
        >
          <Menu size={18} strokeWidth={2.2} />
        </button>

        <div className="admin-top-header-copy">
          <Breadcrumbs items={breadcrumbs} />
        </div>
      </div>

      <div className="admin-top-header-actions">
        <NotificationBell user={user} />

        <DarkModeToggle className="admin-top-header-theme-toggle" />

        <div className="admin-top-header-account" ref={accountMenuRef}>
          <button
            aria-expanded={isAccountMenuOpen}
            aria-haspopup="menu"
            className={`admin-top-header-account-trigger${isAccountMenuOpen ? ' is-open' : ''}`}
            onClick={() => setIsAccountMenuOpen((currentValue) => !currentValue)}
            type="button"
          >
            <span className="admin-top-header-account-avatar">{accountInitial}</span>
            <span className="admin-top-header-account-copy">
              <strong>{accountLabel}</strong>
              <span>{accountSubLabel}</span>
            </span>
            <ChevronDown
              className="admin-top-header-account-chevron"
              size={16}
              strokeWidth={2.2}
            />
          </button>

          {isAccountMenuOpen ? (
            <div className="admin-top-header-account-menu" role="menu">
              <button
                className="admin-top-header-account-menu-item admin-top-header-account-menu-item--password"
                onClick={handleChangePasswordClick}
                role="menuitem"
                type="button"
              >
                <span className="admin-top-header-account-menu-item-icon">
                  <KeyRound size={15} strokeWidth={2.2} />
                </span>
                <span className="admin-top-header-account-menu-item-copy">
                  <span className="admin-top-header-account-menu-item-title">Change Password</span>
                  <span
                    className={`admin-top-header-account-menu-badge${isPasswordExpiryAlert ? ' is-alert' : ''}`}
                  >
                    {passwordExpiryLabel}
                  </span>
                </span>
              </button>

              <div className="admin-top-header-account-menu-divider" role="separator" />

              <button
                className="admin-top-header-account-menu-item"
                onClick={handleLogoutClick}
                role="menuitem"
                type="button"
              >
                <LogOut size={15} strokeWidth={2.2} />
                <span>Logout</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
