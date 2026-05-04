import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import PasswordRequirementList from '../../components/UI/PasswordRequirementList';
import { Archive, ArchiveRestore, Pencil, Search, UserPlus, X } from 'lucide-react';
import Swal from 'sweetalert2';
import useAutoRefresh from '../../hooks/useAutoRefresh';
import { api } from '../../services/api';
import { isPasswordPolicySatisfied } from '../../utils/passwordPolicy';
import { ROLE_OPTIONS } from '../../utils/roles';

const USER_STATUS_OPTIONS = ['Active', 'Inactive'];

const defaultForm = {
  confirmPassword: '',
  email: '',
  password: '',
  role: '',
  status: 'Active',
  username: '',
};

function formatUserEmail(email) {
  const normalizedEmail = String(email || '').trim();
  const [localPart, domain] = normalizedEmail.split('@');

  if (!localPart || !domain) {
    return normalizedEmail;
  }

  const cleanedLocalPart = localPart
    .replace(/(?:^|\.)dummy\.\d+(?=\.|$)/gi, '')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.|\.$/g, '');

  return cleanedLocalPart ? `${cleanedLocalPart}@${domain}` : normalizedEmail;
}

async function fetchUsersFromApi() {
  const response = await api.get('/users.php');
  return Array.isArray(response.data?.users) ? response.data.users : [];
}

function getRequestErrorMessage(error, fallbackMessage) {
  return error.response?.data?.message || fallbackMessage;
}

function toSentenceCaseLabel(label) {
  if (!label) {
    return '';
  }

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function normalizeEditableStatus(status) {
  return USER_STATUS_OPTIONS.includes(status) ? status : '';
}

function getNextUserStatus(status) {
  return status === 'Active' ? 'Inactive' : 'Active';
}

export default function UserManagement({
  itemLabel = 'user',
  itemsLabel = 'users',
  title = 'User Management',
}) {
  const displayItemLabel = toSentenceCaseLabel(itemLabel);
  const formTitle = `${displayItemLabel} Form`;

  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [formData, setFormData] = useState(defaultForm);
  const [formError, setFormError] = useState('');
  const [isPasswordFieldFocused, setIsPasswordFieldFocused] = useState(false);
  const [pageError, setPageError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [processingUserId, setProcessingUserId] = useState(null);
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadUsers = async () => {
      setIsLoading(true);
      setPageError('');

      try {
        const nextUsers = await fetchUsersFromApi();

        if (isMounted) {
          setUsers(nextUsers);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(getRequestErrorMessage(error, 'Unable to load users right now.'));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      isMounted = false;
    };
  }, []);

  // Auto-refresh: silently re-fetch every 10 seconds.
  useAutoRefresh(
    () => { void reloadUsers(); },
    { enabled: true },
  );

  const filteredUsers = users.filter((user) => {
    const searchValue = searchTerm.trim().toLowerCase();
    const isArchived = Number(user.is_archived) === 1;

    if (showArchived !== isArchived) {
      return false;
    }

    if (!searchValue) {
      return true;
    }

    return [user.username, user.role, user.email, user.status]
      .join(' ')
      .toLowerCase()
      .includes(searchValue);
  });

  const archivedUsersCount = users.filter((user) => Number(user.is_archived) === 1).length;

  const resetForm = () => {
    setFormData(defaultForm);
    setEditingUserId(null);
    setFormError('');
    setIsPasswordFieldFocused(false);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (user) => {
    setFormData({
      confirmPassword: '',
      email: formatUserEmail(user.email),
      password: '',
      role: user.role,
      status: normalizeEditableStatus(user.status),
      username: user.username,
    });
    setEditingUserId(user.id);
    setFormError('');
    setIsPasswordFieldFocused(false);
    setIsModalOpen(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((currentData) => ({
      ...currentData,
      [name]: value,
    }));
    setFormError('');
  };

  const reloadUsers = async () => {
    const nextUsers = await fetchUsersFromApi();
    setUsers(nextUsers);
  };

  const handleArchive = async (user) => {
    const confirmation = await Swal.fire({
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d97706',
      confirmButtonText: 'Archive',
      icon: 'warning',
      showCancelButton: true,
      text: `Archive this ${itemLabel}?`,
      title: 'Archive user',
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setProcessingUserId(user.id);
    setPageError('');

    try {
      await api.put(`/users.php?id=${user.id}`, {
        isArchived: true,
      });
      await reloadUsers();
      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        toast: true,
        title: 'User archived',
        width: '18rem',
      });
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, `Unable to archive the ${itemLabel} right now.`),
      );
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleRestore = async (user) => {
    setProcessingUserId(user.id);
    setPageError('');

    try {
      await api.put(`/users.php?id=${user.id}`, {
        isArchived: false,
      });
      await reloadUsers();
      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        toast: true,
        title: 'User restored',
        width: '18rem',
      });
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, `Unable to restore the ${itemLabel} right now.`),
      );
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleStatusToggle = async (user) => {
    const nextStatus = getNextUserStatus(user.status);

    setProcessingUserId(user.id);
    setPageError('');

    try {
      await api.put(`/users.php?id=${user.id}`, {
        email: user.email,
        role: user.role,
        status: nextStatus,
        username: user.username,
      });
      await reloadUsers();
      await Swal.fire({
        icon: 'success',
        position: 'top-end',
        padding: '0.75rem 1rem',
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        toast: true,
        title: `User ${nextStatus.toLowerCase()}`,
        width: '18rem',
      });
    } catch (error) {
      setPageError(
        getRequestErrorMessage(error, `Unable to update the ${itemLabel} status right now.`),
      );
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextUser = {
      email: formData.email.trim(),
      role: formData.role.trim(),
      status: editingUserId === null ? 'Active' : formData.status.trim(),
      username: formData.username.trim(),
    };

    if (!nextUser.username || !nextUser.role || !nextUser.email || !nextUser.status) {
      setFormError(`Please complete all ${itemLabel} fields.`);
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(nextUser.email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (editingUserId === null) {
      if (!formData.password) {
        setFormError(`Please enter a password for the new ${itemLabel}.`);
        return;
      }

      if (!isPasswordPolicySatisfied(formData.password)) {
        setFormError(
          'Password must be at least 8 characters long and include at least 3 of the following: lowercase letters, uppercase letters, numbers, and special characters.',
        );
        return;
      }

      if (formData.password !== formData.confirmPassword) {
        setFormError('Password and confirm password do not match.');
        return;
      }

      nextUser.password = formData.password;
    }

    setIsSaving(true);
    setFormError('');

    try {
      if (editingUserId !== null) {
        await api.put(`/users.php?id=${editingUserId}`, nextUser);
      } else {
        await api.post('/users.php', nextUser);
      }

      await reloadUsers();
      closeModal();
    } catch (error) {
      setFormError(
        getRequestErrorMessage(error, `Unable to save the ${itemLabel} right now.`),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const shouldShowPasswordPolicy =
    editingUserId === null && (isPasswordFieldFocused || formData.password.length > 0);

  return (
    <section className="user-management-page">
      <h2 className="user-management-title">{title}</h2>

      <div className="user-management-toolbar">
        <div className="user-management-search">
          <Search size={16} strokeWidth={2.2} />
          <input
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={`Search ${showArchived ? `archived ${itemsLabel}` : itemsLabel}...`}
            type="text"
            value={searchTerm}
          />
        </div>

        <div className="user-management-toolbar-actions">
          <button
            className={`user-action-button user-archive-toggle${showArchived ? ' is-active' : ''}`}
            onClick={() => setShowArchived((currentValue) => !currentValue)}
            type="button"
          >
            <Archive size={16} strokeWidth={2.2} />
            <span>
              {showArchived ? `Active ${toSentenceCaseLabel(itemsLabel)}` : `Archived (${archivedUsersCount})`}
            </span>
          </button>

          {!showArchived ? (
            <button className="user-management-add" onClick={openAddModal} type="button">
              <UserPlus size={16} strokeWidth={2.2} />
              <span>{`Add ${itemLabel}`}</span>
            </button>
          ) : null}
        </div>
      </div>

      {pageError ? <p className="auth-error user-management-message">{pageError}</p> : null}

      <section className="user-management-table-card">
        <div className="user-management-table-scroll">
          <div className="user-management-table">
            <div className="user-management-row user-management-row-head">
              <span>#</span>
              <span>Username</span>
              <span>Role</span>
              <span>Email</span>
              <span>Status</span>
              <span>Actions</span>
            </div>

            {isLoading ? (
              <div className="user-management-empty">Loading users...</div>
            ) : filteredUsers.length === 0 ? (
              <div className="user-management-empty">
                {searchTerm.trim()
                  ? `No ${showArchived ? `archived ${itemsLabel}` : itemsLabel} matched your search.`
                  : showArchived
                    ? `No archived ${itemsLabel} yet.`
                    : `No ${itemsLabel} added yet.`}
              </div>
            ) : (
              filteredUsers.map((user, index) => (
                <div key={user.id} className="user-management-row">
                  <span>{index + 1}</span>
                  <span>{user.username}</span>
                  <span>{user.role}</span>
                  <span>{formatUserEmail(user.email)}</span>
                  {showArchived ? (
                    <span className={`user-status-pill user-status-${user.status.toLowerCase()}`}>
                      {user.status}
                    </span>
                  ) : (
                    <button
                      aria-label={`${user.status === 'Active' ? 'Deactivate' : 'Activate'} user`}
                      className={`user-status-pill user-status-toggle user-status-${user.status.toLowerCase()}`}
                      disabled={isSaving || processingUserId === user.id}
                      onClick={() => handleStatusToggle(user)}
                      title={`${user.status === 'Active' ? 'Set to Inactive' : 'Set to Active'}`}
                      type="button"
                    >
                      {processingUserId === user.id ? 'Updating...' : user.status}
                    </button>
                  )}
                  <div className="user-management-actions">
                    {showArchived ? (
                      <button
                        aria-label={processingUserId === user.id ? 'Restoring user' : 'Restore user'}
                        className="user-action-button user-action-restore user-row-action-button"
                        onClick={() => handleRestore(user)}
                        disabled={isSaving || processingUserId === user.id}
                        title={processingUserId === user.id ? 'Restoring user' : 'Restore user'}
                        type="button"
                      >
                        <ArchiveRestore size={20} strokeWidth={2.3} />
                      </button>
                    ) : (
                      <>
                        <button
                          aria-label="Edit user"
                          className="user-action-button user-row-action-button"
                          onClick={() => openEditModal(user)}
                          disabled={isSaving || processingUserId === user.id}
                          title="Edit user"
                          type="button"
                        >
                          <Pencil size={20} strokeWidth={2.3} />
                        </button>

                        <button
                          aria-label={processingUserId === user.id ? 'Archiving user' : 'Archive user'}
                          className="user-action-button settings-action-archive user-row-action-button"
                          onClick={() => handleArchive(user)}
                          disabled={isSaving || processingUserId === user.id}
                          title={processingUserId === user.id ? 'Archiving user' : 'Archive user'}
                          type="button"
                        >
                          <Archive size={20} strokeWidth={2.3} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {isModalOpen ? (
        <div className="user-modal-backdrop">
          <div className="user-modal">
            <div className="user-modal-header">
              <div>
                <p className="dashboard-card-label">{formTitle}</p>
                <h3>{editingUserId !== null ? `Edit ${itemLabel}` : `Add ${itemLabel}`}</h3>
              </div>

              <button className="user-modal-close" onClick={closeModal} type="button">
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>

            <form className="user-modal-form" onSubmit={handleSubmit}>
              <label className="user-modal-field" htmlFor="username">
                <span>Username</span>
                <input
                  id="username"
                  name="username"
                  onChange={handleChange}
                  placeholder="Enter username"
                  type="text"
                  value={formData.username}
                />
              </label>

              <label className="user-modal-field" htmlFor="role">
                <span>Role</span>
                <select id="role" name="role" onChange={handleChange} value={formData.role}>
                  <option value="">Select a role</option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </label>

              <label className="user-modal-field" htmlFor="email">
                <span>Email</span>
                <input
                  autoComplete="email"
                  id="email"
                  name="email"
                  onChange={handleChange}
                  placeholder="Enter email address"
                  type="email"
                  value={formData.email}
                />
              </label>

              {editingUserId !== null ? (
                <label className="user-modal-field" htmlFor="status">
                  <span>Status</span>
                  <select
                    id="status"
                    name="status"
                    onChange={handleChange}
                    value={formData.status}
                  >
                    <option value="">Select a status</option>
                    {USER_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              {editingUserId === null ? (
                <>
                  <label className="user-modal-field" htmlFor="password">
                    <span>Password</span>
                    <input
                      autoComplete="new-password"
                      id="password"
                      name="password"
                      onChange={handleChange}
                      onBlur={() => setIsPasswordFieldFocused(false)}
                      onFocus={() => setIsPasswordFieldFocused(true)}
                      placeholder="Enter password"
                      type="password"
                      value={formData.password}
                    />
                  </label>

                  <AnimatePresence initial={false}>
                    {shouldShowPasswordPolicy ? (
                      <motion.div
                        animate={{ height: 'auto', opacity: 1, y: 0 }}
                        className="password-policy-motion"
                        exit={{ height: 0, opacity: 0, y: -10 }}
                        initial={{ height: 0, opacity: 0, y: -10 }}
                        transition={{
                          duration: 0.22,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <PasswordRequirementList password={formData.password} />
                      </motion.div>
                    ) : null}
                  </AnimatePresence>

                  <label className="user-modal-field" htmlFor="confirmPassword">
                    <span>Confirm Password</span>
                    <input
                      autoComplete="new-password"
                      id="confirmPassword"
                      name="confirmPassword"
                      onChange={handleChange}
                      placeholder="Confirm password"
                      type="password"
                      value={formData.confirmPassword}
                    />
                  </label>
                </>
              ) : null}

              {formError ? <p className="auth-error">{formError}</p> : null}

              <div className="user-modal-actions">
                <button
                  className="user-modal-secondary"
                  disabled={isSaving}
                  onClick={closeModal}
                  type="button"
                >
                  Cancel
                </button>
                <button className="user-management-add" disabled={isSaving} type="submit">
                  {isSaving
                    ? editingUserId !== null
                      ? 'Saving...'
                      : 'Adding...'
                    : editingUserId !== null
                      ? 'Save changes'
                      : `Add ${itemLabel}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
