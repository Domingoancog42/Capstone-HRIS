import React, { useEffect, useMemo, useRef, useState } from 'react';
import Swal from 'sweetalert2';
import { Heart, MessageSquareText } from 'lucide-react';
import CertificatePreviewModal from '../../../components/CertificatePreviewModal';
import { createDefaultCertificateDesign } from '../../../services/certificateService';
import {
  addRewardComment,
  createRewardActorKey,
  fetchRecognitionFeed,
  likeReward,
} from '../../../services/rewardService';

function buildAvatarLabel(name) {
  return String(name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function formatCommentTimestamp(value) {
  if (!value) {
    return 'Just now';
  }

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Just now';
  }

  return new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
  }).format(parsedDate);
}

function formatRewardTimestamp(createdAt, awardDate) {
  const sourceValue = createdAt || awardDate;

  if (!sourceValue) {
    return '';
  }

  const parsedDate = new Date(sourceValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return String(awardDate || sourceValue);
  }

  return new Intl.DateTimeFormat('en-PH', {
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsedDate);
}

export default function RecognitionFeed({ user }) {
  const likeAnimationTimersRef = useRef({});
  const [animatedLikeRewardId, setAnimatedLikeRewardId] = useState('');
  const [commentDrafts, setCommentDrafts] = useState({});
  const [expandedComments, setExpandedComments] = useState({});
  const [feed, setFeed] = useState([]);
  const [isLikingRewardId, setIsLikingRewardId] = useState('');
  const [isSubmittingCommentId, setIsSubmittingCommentId] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const currentUserLikeKey = useMemo(() => createRewardActorKey(user), [user]);

  useEffect(() => {
    let isMounted = true;

    const loadFeed = async () => {
      const nextFeed = await fetchRecognitionFeed();

      if (isMounted) {
        setFeed(nextFeed);
      }
    };

    void loadFeed();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(likeAnimationTimersRef.current).forEach((timeoutId) => clearTimeout(timeoutId));
    },
    [],
  );

  const previewDesign = useMemo(() => {
    if (previewItem?.template_snapshot) {
      return previewItem.template_snapshot;
    }

    return previewItem?.certificate_preview_url ? null : createDefaultCertificateDesign();
  }, [previewItem]);

  const syncUpdatedReward = (updatedReward) => {
    if (!updatedReward) {
      return;
    }

    setFeed((currentFeed) =>
      currentFeed.map((item) => (item.id === updatedReward.id ? updatedReward : item)),
    );
    setPreviewItem((currentPreviewItem) =>
      currentPreviewItem?.id === updatedReward.id ? updatedReward : currentPreviewItem,
    );
  };

  const handleLike = async (rewardId) => {
    try {
      setIsLikingRewardId(String(rewardId));
      const updatedReward = await likeReward(rewardId, user);
      const rewardKey = String(rewardId);
      const didLikeReward = Boolean(
        currentUserLikeKey &&
          Array.isArray(updatedReward?.liked_by) &&
          updatedReward.liked_by.includes(currentUserLikeKey),
      );

      if (likeAnimationTimersRef.current[rewardKey]) {
        clearTimeout(likeAnimationTimersRef.current[rewardKey]);
        delete likeAnimationTimersRef.current[rewardKey];
      }

      syncUpdatedReward(updatedReward);

      if (didLikeReward) {
        setAnimatedLikeRewardId(rewardKey);
        likeAnimationTimersRef.current[rewardKey] = setTimeout(() => {
          setAnimatedLikeRewardId((currentRewardId) =>
            currentRewardId === rewardKey ? '' : currentRewardId,
          );
          delete likeAnimationTimersRef.current[rewardKey];
        }, 420);
      } else {
        setAnimatedLikeRewardId((currentRewardId) =>
          currentRewardId === rewardKey ? '' : currentRewardId,
        );
      }
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to save your like right now.',
        title: 'Like failed',
      });
    } finally {
      setIsLikingRewardId('');
    }
  };

  const handleToggleComments = (rewardId) => {
    setExpandedComments((currentState) => ({
      ...currentState,
      [rewardId]: !currentState[rewardId],
    }));
  };

  const handleCommentDraftChange = (rewardId, value) => {
    setCommentDrafts((currentDrafts) => ({
      ...currentDrafts,
      [rewardId]: value,
    }));
  };

  const handleCommentSubmit = async (rewardId) => {
    const nextDraft = String(commentDrafts[rewardId] || '').trim();

    if (!nextDraft) {
      await Swal.fire({
        icon: 'warning',
        text: 'Please enter a comment before posting.',
        title: 'Empty comment',
      });
      return;
    }

    try {
      setIsSubmittingCommentId(String(rewardId));
      const updatedReward = await addRewardComment(rewardId, {
        author_id: user?.id || null,
        author_name: user?.username || user?.full_name || user?.role || 'HR Team',
        author_role: user?.role || '',
        body: nextDraft,
      });

      syncUpdatedReward(updatedReward);
      setCommentDrafts((currentDrafts) => ({
        ...currentDrafts,
        [rewardId]: '',
      }));
      setExpandedComments((currentState) => ({
        ...currentState,
        [rewardId]: true,
      }));
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        text: error.message || 'Unable to post your comment right now.',
        title: 'Comment failed',
      });
    } finally {
      setIsSubmittingCommentId('');
    }
  };

  return (
    <section className="recognition-feed-page">
      <div className="dashboard-section-header">
        <div>
          <p className="dashboard-section-kicker">Recognition Feed</p>
          <h2>Professional recognition timeline</h2>
        </div>
      </div>
      {feed.length === 0 ? (
        <article className="dashboard-card rewards-feed-empty">
          <h3>No recognition posts yet</h3>
          <p>
            Published rewards will appear here once a recognition has been issued from the
            reward form or certificate designer.
          </p>
        </article>
      ) : (
        <div className="recognition-feed-list">
          {feed.map((item) => {
            const hasLiked = Boolean(
              currentUserLikeKey &&
                Array.isArray(item.liked_by) &&
                item.liked_by.includes(currentUserLikeKey),
            );
            const isLikeAnimating = animatedLikeRewardId === String(item.id);
            const likeButtonClassName = [
              'recognition-feed-like-button',
              hasLiked ? 'is-active' : '',
              isLikeAnimating ? 'is-burst' : '',
            ]
              .filter(Boolean)
              .join(' ');
            const commentButtonClassName = [
              'recognition-feed-comment-toggle',
              expandedComments[item.id] ? 'is-active' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <article className="dashboard-card recognition-feed-card" key={item.id}>
                <div className="recognition-feed-header">
                  <div className="recognition-feed-profile">
                    {item.employee_photo ? (
                      <img
                        alt={item.employee_name}
                        className="recognition-feed-avatar-image"
                        src={item.employee_photo}
                      />
                    ) : (
                      <span className="recognition-feed-avatar">
                        {buildAvatarLabel(item.employee_name)}
                      </span>
                    )}

                    <div>
                      <strong>{item.employee_name}</strong>
                      <span>{formatRewardTimestamp(item.created_at, item.award_date)}</span>
                    </div>
                  </div>

                </div>

                <div className="recognition-feed-copy">
                  <h3>{item.reward_title}</h3>
                  <p>{item.description}</p>
                </div>

                <button
                  className="recognition-feed-preview"
                  onClick={() => setPreviewItem(item)}
                  type="button"
                >
                  <div className="recognition-feed-preview-card">
                    <span>Certificate Preview</span>
                    {item.certificate_preview_url ? (
                      <img alt="Certificate preview" src={item.certificate_preview_url} />
                    ) : (
                      <div className="recognition-feed-preview-empty">
                        Certificate preview will appear after generation.
                      </div>
                    )}
                  </div>
                </button>

                <div className="recognition-feed-actions">
                  <button
                    aria-pressed={hasLiked}
                    className={likeButtonClassName}
                    disabled={isLikingRewardId === String(item.id)}
                    onClick={() => handleLike(item.id)}
                    type="button"
                  >
                    <Heart
                      className="recognition-feed-heart-icon"
                      fill={hasLiked ? 'currentColor' : 'none'}
                      size={16}
                      strokeWidth={2.2}
                    />
                    <span>{item.like_count || 0} Likes</span>
                  </button>

                  <button
                    className={commentButtonClassName}
                    onClick={() => handleToggleComments(item.id)}
                    type="button"
                  >
                    <MessageSquareText size={16} strokeWidth={2.2} />
                    <span>{item.comment_count || 0} Comments</span>
                  </button>
                </div>

                {expandedComments[item.id] ? (
                  <div className="recognition-feed-comments">
                    <div className="recognition-feed-comment-list">
                      {item.comments?.length > 0 ? (
                        item.comments.map((comment) => (
                          <article className="recognition-feed-comment-item" key={comment.id}>
                            <div className="recognition-feed-comment-meta">
                              <strong>{comment.author_name || 'HR Team'}</strong>
                              <span>
                                {[comment.author_role, formatCommentTimestamp(comment.created_at)]
                                  .filter(Boolean)
                                  .join(' | ')}
                              </span>
                            </div>
                            <p>{comment.body}</p>
                          </article>
                        ))
                      ) : (
                        <div className="recognition-feed-comment-empty">
                          No comments yet. Start the conversation here.
                        </div>
                      )}
                    </div>

                    <div className="recognition-feed-comment-form">
                      <textarea
                        onChange={(event) =>
                          handleCommentDraftChange(item.id, event.target.value)
                        }
                        placeholder="Write a comment..."
                        rows={3}
                        value={commentDrafts[item.id] || ''}
                      />

                      <button
                        className="rewards-primary-action recognition-feed-comment-submit"
                        disabled={isSubmittingCommentId === String(item.id)}
                        onClick={() => handleCommentSubmit(item.id)}
                        type="button"
                      >
                        {isSubmittingCommentId === String(item.id)
                          ? 'Posting...'
                          : 'Post Comment'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <CertificatePreviewModal
        design={previewDesign}
        employee={previewItem?.employee}
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        previewImageUrl={previewItem?.certificate_preview_url || ''}
        reward={previewItem}
        title={previewItem?.reward_title || 'Certificate Preview'}
      />
    </section>
  );
}
