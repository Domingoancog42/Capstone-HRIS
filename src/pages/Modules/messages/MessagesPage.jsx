import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquareText, Search, Send } from 'lucide-react';
import { api } from '../../../services/api';

function formatTimestamp(value) {
  if (!value) {
    return '';
  }

  const parsedDate = new Date(String(value).replace(' ', 'T'));

  if (Number.isNaN(parsedDate.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
  }).format(parsedDate);
}

function getInitials(name = '') {
  const parts = String(name || 'User')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return (parts[0]?.[0] || 'U') + (parts[1]?.[0] || '');
}

function getUserDisplayName(user) {
  return user?.name || user?.email || 'User';
}

function getMessagePreview(message) {
  const text = String(message?.message_text || '').trim();
  return text || 'No messages yet';
}

export default function MessagesPage() {
  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [pageError, setPageError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const loadMessages = async (silent = false) => {
      if (!silent) {
        setIsLoading(true);
      }
      setPageError('');

      try {
        const response = await api.get('/messages.php', {
          params: selectedUserId ? { with_user_id: selectedUserId } : undefined,
        });

        if (!isMounted) {
          return;
        }

        const nextUsers = Array.isArray(response.data?.users) ? response.data.users : [];
        const nextConversations = Array.isArray(response.data?.conversations)
          ? response.data.conversations
          : [];

        setUsers(nextUsers);
        setConversations(nextConversations);

        if (selectedUserId) {
          setMessages(Array.isArray(response.data?.messages) ? response.data.messages : []);
          setSelectedUser(response.data?.selected_user || nextUsers.find(
            (user) => Number(user.id) === Number(selectedUserId),
          ) || null);
        } else if (nextConversations.length > 0) {
          const firstConversationUser = nextConversations[0].user || null;

          setSelectedUser(firstConversationUser);
          setSelectedUserId(firstConversationUser?.id || null);
        }
      } catch (error) {
        if (isMounted) {
          setPageError(error.response?.data?.message || 'Unable to load messages right now.');
        }
      } finally {
        if (isMounted && !silent) {
          setIsLoading(false);
        }
      }
    };

    loadMessages(false);
    const intervalId = window.setInterval(() => loadMessages(true), 3000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [selectedUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  const threads = useMemo(() => {
    const conversationsByUserId = new Map(
      conversations
        .filter((conversation) => conversation?.user?.id)
        .map((conversation) => [Number(conversation.user.id), conversation]),
    );
    const mergedThreads = users.map((user) => ({
      conversation: conversationsByUserId.get(Number(user.id)) || null,
      user,
    }));
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return mergedThreads
      .filter(({ user }) => {
        if (!normalizedSearch) {
          return true;
        }

        return [
          user.name,
          user.email,
          user.role,
        ]
          .join(' ')
          .toLowerCase()
          .includes(normalizedSearch);
      })
      .sort((leftThread, rightThread) => {
        const leftLatest = leftThread.conversation?.latest_message?.created_at || '';
        const rightLatest = rightThread.conversation?.latest_message?.created_at || '';

        if (leftLatest || rightLatest) {
          return String(rightLatest).localeCompare(String(leftLatest));
        }

        return getUserDisplayName(leftThread.user).localeCompare(
          getUserDisplayName(rightThread.user),
          'en',
        );
      });
  }, [conversations, searchTerm, users]);

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setSelectedUserId(Number(user.id));
    setMessages([]);
    setPageError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedUserId || !draftMessage.trim()) {
      return;
    }

    setIsSending(true);
    setPageError('');

    try {
      await api.post('/messages.php', {
        message_text: draftMessage.trim(),
        receiver_id: selectedUserId,
      });
      setDraftMessage('');

      const response = await api.get('/messages.php', {
        params: { with_user_id: selectedUserId },
      });
      setMessages(Array.isArray(response.data?.messages) ? response.data.messages : []);
      setConversations(Array.isArray(response.data?.conversations) ? response.data.conversations : []);
      setUsers(Array.isArray(response.data?.users) ? response.data.users : []);
      setSelectedUser(response.data?.selected_user || selectedUser);
    } catch (error) {
      setPageError(error.response?.data?.message || 'Unable to send this message.');
    } finally {
      setIsSending(false);
    }
  };

  const resolvedSelectedUser = selectedUser || users.find(
    (user) => Number(user.id) === Number(selectedUserId),
  ) || null;

  return (
    <section className="messages-page">
      <aside className="messages-thread-panel">
        <div className="messages-thread-header">
          <div>
            <p className="dashboard-section-kicker">Messages</p>
            <h2>Inbox</h2>
          </div>
        </div>

        <label className="messages-search">
          <Search size={16} strokeWidth={2.2} />
          <input
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search people..."
            type="search"
            value={searchTerm}
          />
        </label>

        <div className="messages-thread-list">
          {isLoading ? (
            <div className="messages-empty-list">Loading conversations.</div>
          ) : threads.length > 0 ? (
            threads.map(({ conversation, user }) => {
              const isSelected = Number(user.id) === Number(selectedUserId);
              const unreadCount = Number(conversation?.unread_count || 0);

              return (
                <button
                  className={`messages-thread-item${isSelected ? ' is-active' : ''}`}
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  type="button"
                >
                  <span className="messages-avatar">{getInitials(getUserDisplayName(user))}</span>
                  <span className="messages-thread-copy">
                    <strong>{getUserDisplayName(user)}</strong>
                    <small>{conversation ? getMessagePreview(conversation.latest_message) : user.role || user.email}</small>
                  </span>
                  <span className="messages-thread-meta">
                    <small>{formatTimestamp(conversation?.latest_message?.created_at)}</small>
                    {unreadCount > 0 ? <em>{unreadCount}</em> : null}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="messages-empty-list">No users available for messaging.</div>
          )}
        </div>
      </aside>

      <section className="messages-chat-panel">
        {resolvedSelectedUser ? (
          <>
            <header className="messages-chat-header">
              <span className="messages-avatar">{getInitials(getUserDisplayName(resolvedSelectedUser))}</span>
              <div>
                <h3>{getUserDisplayName(resolvedSelectedUser)}</h3>
                <p>{resolvedSelectedUser.role || resolvedSelectedUser.email || 'Active user'}</p>
              </div>
            </header>

            {pageError ? <p className="auth-error messages-error">{pageError}</p> : null}

            <div className="messages-chat-body">
              {messages.length > 0 ? (
                messages.map((message) => (
                  <article
                    className={`messages-bubble${message.is_mine ? ' is-mine' : ' is-theirs'}`}
                    key={message.id}
                  >
                    <p>{message.message_text}</p>
                    <time>{formatTimestamp(message.created_at)}</time>
                  </article>
                ))
              ) : (
                <div className="messages-empty-chat">
                  <MessageSquareText size={28} strokeWidth={1.8} />
                  <p>No messages yet.</p>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form className="messages-compose" onSubmit={handleSubmit}>
              <textarea
                onChange={(event) => setDraftMessage(event.target.value)}
                placeholder="Write a message..."
                rows={1}
                value={draftMessage}
              />
              <button
                aria-label="Send message"
                disabled={isSending || !draftMessage.trim()}
                type="submit"
              >
                <Send size={18} strokeWidth={2.4} />
              </button>
            </form>
          </>
        ) : (
          <div className="messages-empty-chat messages-empty-chat-full">
            <MessageSquareText size={34} strokeWidth={1.8} />
            <h3>Select a conversation</h3>
            <p>Choose a user from the list to start messaging.</p>
            {pageError ? <p className="auth-error messages-error">{pageError}</p> : null}
          </div>
        )}
      </section>
    </section>
  );
}
