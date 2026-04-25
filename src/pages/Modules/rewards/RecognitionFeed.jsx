import React, { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import { Heart, MessageSquareText } from 'lucide-react';
import CertificatePreviewModal from '../../../components/CertificatePreviewModal';
import { createDefaultCertificateDesign } from '../../../services/certificateService';
import { fetchRecognitionFeed } from '../../../services/rewardService';

function buildAvatarLabel(name) {
  return String(name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export default function RecognitionFeed() {
  const [feed, setFeed] = useState([]);
  const [previewItem, setPreviewItem] = useState(null);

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

  const previewDesign = useMemo(() => {
    if (!previewItem?.certificate_preview_url) {
      return createDefaultCertificateDesign();
    }

    return previewItem.template_snapshot || createDefaultCertificateDesign();
  }, [previewItem]);

  const handleLike = (rewardId) => {
    setFeed((currentFeed) =>
      currentFeed.map((item) =>
        item.id === rewardId
          ? { ...item, like_count: Number(item.like_count || 0) + 1 }
          : item,
      ),
    );
  };

  const handleComment = async () => {
    await Swal.fire({
      icon: 'info',
      text: 'Commenting is reserved for internal workflows and can be wired to a future endpoint.',
      title: 'Internal Commenting',
    });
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
          {feed.map((item) => (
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
                    <span>{item.award_date}</span>
                  </div>
                </div>

                <span className="recognition-feed-badge">{item.category}</span>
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
                <button onClick={() => handleLike(item.id)} type="button">
                  <Heart size={16} strokeWidth={2.2} />
                  <span>{item.like_count || 0} Like</span>
                </button>

                <button onClick={handleComment} type="button">
                  <MessageSquareText size={16} strokeWidth={2.2} />
                  <span>Comment</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <CertificatePreviewModal
        design={previewDesign}
        employee={previewItem?.employee}
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        reward={previewItem}
        title={previewItem?.reward_title || 'Certificate Preview'}
      />
    </section>
  );
}
