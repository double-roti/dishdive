import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

// Drag-and-drop usage on any Dish Detail page:
// <DishReviews dishId={dish._id} onStatsChange={(stats) => ...} />
export default function DishReviews({ dishId, onStatsChange }) {
  // Guests (not logged in) can read reviews but cannot write, edit, delete or report them.
  const { user, loading: authLoading } = useAuth();
  const isLoggedIn = Boolean(user);
  const [reviews, setReviews] = useState([]);
  const [currentUserId, setCurrentUserId] = useState('');
  const [stats, setStats] = useState({ avgRating: 0, reviewCount: 0 });
  const [sortBy, setSortBy] = useState('newest');
  const [error, setError] = useState('');

  // New review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit review state
  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  // Popup states
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [reviewToReport, setReviewToReport] = useState(null);
  const [reportReason, setReportReason] = useState('Spam or fake review');

  async function fetchReviews() {
    try {
      const res = await api.get(`/reviews/dish/${dishId}`);
      setReviews(res.data.reviews);
      setCurrentUserId(res.data.currentUserId);
      const nextStats = {
        avgRating: res.data.dish.avgRating,
        reviewCount: res.data.dish.reviewCount
      };
      setStats(nextStats);
      if (onStatsChange) onStatsChange(nextStats);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load reviews.');
    }
  }

  useEffect(() => {
    if (dishId) fetchReviews();
  }, [dishId]);

  const userAlreadyReviewed = reviews.some(
    (r) => (r.user?._id || r.user) === currentUserId
  );

  async function handlePostReview(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      await api.post(`/reviews/dish/${dishId}`, { rating, comment });
      setRating(5);
      setComment('');
      await fetchReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post review.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(review) {
    setEditingId(review._id);
    setEditRating(review.rating);
    setEditComment(review.comment || '');
  }

  async function handleSaveEdit(reviewId) {
    setSubmitting(true);
    setError('');

    try {
      await api.put(`/reviews/${reviewId}`, {
        rating: editRating,
        comment: editComment
      });
      setEditingId(null);
      await fetchReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update review.');
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDeleteReview() {
    if (!reviewToDelete) return;
    try {
      await api.delete(`/reviews/${reviewToDelete._id}`);
      setReviewToDelete(null);
      await fetchReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete review.');
      setReviewToDelete(null);
    }
  }

  async function confirmReportReview(e) {
    e.preventDefault();
    if (!reviewToReport) return;
    try {
      await api.post(`/reviews/${reviewToReport._id}/report`, { reason: reportReason });
      setReviewToReport(null);
      setReportReason('Spam or fake review');
      await fetchReviews();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to report review.');
      setReviewToReport(null);
    }
  }

  const sortedReviews = [...reviews].sort((a, b) => {
    if (sortBy === 'highest') return b.rating - a.rating;
    if (sortBy === 'lowest') return a.rating - b.rating;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  function renderStarPicker(value, onSelect) {
    return (
      <span>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onSelect(star)}
            title={`${star} star${star > 1 ? 's' : ''}`}
          >
            {star <= value ? '★' : '☆'}
          </button>
        ))}{' '}
        ({value}/5)
      </span>
    );
  }

  return (
    <section>
      <h2>
        Reviews — ★ {stats.avgRating} ({stats.reviewCount}{' '}
        {stats.reviewCount === 1 ? 'review' : 'reviews'})
      </h2>

      {error && <p><strong>Error:</strong> {error}</p>}

      {/* Delete Confirmation Popup */}
      {reviewToDelete && (
        <dialog open>
          <h3>Delete Review</h3>
          <p>Are you sure you want to delete your review?</p>
          <button type="button" onClick={confirmDeleteReview}>
            Yes, Delete
          </button>{' '}
          <button type="button" onClick={() => setReviewToDelete(null)}>
            Cancel
          </button>
        </dialog>
      )}

      {/* Report Review Popup */}
      {reviewToReport && (
        <dialog open>
          <h3>Report Review</h3>
          <form onSubmit={confirmReportReview}>
            <p>Why are you reporting this review?</p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            >
              <option value="Spam or fake review">Spam or fake review</option>
              <option value="Offensive language">Offensive language</option>
              <option value="Off-topic or wrong dish">Off-topic or wrong dish</option>
            </select>{' '}
            <button type="submit">Submit Report</button>{' '}
            <button type="button" onClick={() => setReviewToReport(null)}>
              Cancel
            </button>
          </form>
        </dialog>
      )}

      {/* Write a Review Form: only for logged-in users */}
      {authLoading ? null : !isLoggedIn ? (
        <p>
          <em>
            <Link to="/login">Log in</Link> or <Link to="/register">create an account</Link> to write a review.
          </em>
        </p>
      ) : userAlreadyReviewed ? (
        <p><em>You have already reviewed this dish. Use Edit on your review below to update it.</em></p>
      ) : (
        <fieldset>
          <legend>Write a Review</legend>
          <form onSubmit={handlePostReview}>
            <p>Rating: {renderStarPicker(rating, setRating)}</p>
            <p>
              <textarea
                rows="3"
                cols="45"
                placeholder="How was the dish? Taste, portion, spice level..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </p>
            <p>
              <button type="submit" disabled={submitting}>
                {submitting ? 'Posting...' : 'Post Review'}
              </button>
            </p>
          </form>
        </fieldset>
      )}

      {/* Sort Dropdown */}
      {reviews.length > 1 && (
        <p>
          Sort by:{' '}
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="newest">Newest First</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
        </p>
      )}

      {/* List of Reviews */}
      {sortedReviews.length === 0 ? (
        <p>No reviews yet. Be the first to rate this dish!</p>
      ) : (
        sortedReviews.map((rev) => {
          const isMine = (rev.user?._id || rev.user) === currentUserId;
          const authorName = rev.user?.name || rev.user?.username || rev.user?.email || 'Foodie';

          return (
            <fieldset key={rev._id}>
              <legend>
                <strong>{authorName}</strong> {isMine && '(You)'} —{' '}
                {new Date(rev.createdAt).toLocaleDateString()}
              </legend>

              {editingId === rev._id ? (
                <div>
                  <p>Rating: {renderStarPicker(editRating, setEditRating)}</p>
                  <p>
                    <textarea
                      rows="3"
                      cols="45"
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                    />
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSaveEdit(rev._id)}
                  >
                    {submitting ? 'Saving...' : 'Save Changes'}
                  </button>{' '}
                  <button type="button" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <div>
                  <p>
                    {'★'.repeat(rev.rating)}
                    {'☆'.repeat(5 - rev.rating)} ({rev.rating}/5)
                  </p>
                  {rev.comment && <p>{rev.comment}</p>}

                  <p>
                    {isMine && (
                      <>
                        <button type="button" onClick={() => startEdit(rev)}>
                          Edit
                        </button>{' '}
                        <button type="button" onClick={() => setReviewToDelete(rev)}>
                          Delete
                        </button>{' '}
                      </>
                    )}

                    {isLoggedIn && !isMine && (rev.isReported ? (
                      <small><em>(Reported: {rev.reportReason})</em></small>
                    ) : (
                      <button type="button" onClick={() => setReviewToReport(rev)}>
                        Report
                      </button>
                    ))}
                  </p>
                </div>
              )}
            </fieldset>
          );
        })
      )}
    </section>
  );
}