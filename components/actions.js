'use client';

import { useState } from 'react';
import { Film, Play } from 'lucide-react';
import { api } from '@/lib/api';
import { useFeedback } from './feedback';
import { Person } from './ui';

// Every staff action in one place, each behind a confirm dialog that explains what will
// happen in plain words. All of them are written to the audit log by the API.

// The API wants optional notes to be at least 3 characters; shorter ones ("ok") are dropped
// rather than failing the whole action.
const optionalNote = (note) => {
  const n = note?.trim();
  return n && n.length >= 3 ? { note: n } : {};
};

export const REJECT_PRESETS = [
  'This is not a volunteering activity.',
  'Spam or advertising.',
  'The photo or video is not appropriate.',
  'It shares someone’s personal information.',
  'The claims look false or misleading.',
  'This is a duplicate post.',
];

export const REMOVE_PRESETS = ['Harassment or bullying.', 'Hate speech.', 'Spam.', 'Nudity or sexual content.', 'Violence or threats.', 'Shares personal information.'];

export const SUSPEND_PRESETS = ['Repeated harassment of other members.', 'Spam or fake account.', 'Posting harmful content after warnings.', 'Impersonating someone else.', 'Scam or fraud.'];

export function useActions() {
  const { confirm, toast } = useFeedback();

  const run = (opts) => confirm(opts);

  return {
    toast,
    approvePost: (post) =>
      run({
        title: 'Approve this post?',
        message: `“${post.title}” goes live for everyone who is allowed to see it, and ${post.author?.name ?? 'the author'} gets a notification.`,
        confirmLabel: 'Approve',
        tone: 'success',
        reason: { label: 'Note (optional)', placeholder: 'Only staff see this note.', required: false },
        action: (note) => api.post(`/admin/posts/${post.id}/approve`, optionalNote(note)),
        success: 'Post approved and live',
      }),
    rejectPost: (post) =>
      run({
        title: 'Reject this post?',
        message: `“${post.title}” is hidden from everyone except the author. They are told why, using the reason below.`,
        confirmLabel: 'Reject post',
        tone: 'danger',
        reason: { label: 'Reason (the author sees this)', presets: REJECT_PRESETS },
        action: (reason) => api.post(`/admin/posts/${post.id}/reject`, { reason }),
        success: 'Post rejected',
      }),
    featurePost: (post, on) =>
      run({
        title: on ? 'Feature this post?' : 'Remove from Featured?',
        message: on ? 'It will show in Explore → Featured for everyone. Use this for great examples of volunteering.' : 'It stays live but leaves the Featured list.',
        confirmLabel: on ? 'Feature' : 'Unfeature',
        action: () => (on ? api.post(`/admin/posts/${post.id}/feature`) : api.del(`/admin/posts/${post.id}/feature`)),
        success: on ? 'Post featured' : 'Removed from Featured',
      }),
    deleteComment: (comment) =>
      run({
        title: 'Delete this comment?',
        message: `“${comment.text.slice(0, 140)}${comment.text.length > 140 ? '…' : ''}” and all its replies are deleted for good.`,
        confirmLabel: 'Delete comment',
        tone: 'danger',
        reason: { label: 'Reason (saved in the audit log)', presets: REMOVE_PRESETS },
        action: (reason) => api.del(`/admin/comments/${comment.id}`, { reason }),
        success: 'Comment deleted',
      }),
    deleteStory: (story) =>
      run({
        title: 'Remove this story?',
        message: 'The story and its photo or video are deleted straight away.',
        confirmLabel: 'Remove story',
        tone: 'danger',
        reason: { label: 'Reason (saved in the audit log)', presets: REMOVE_PRESETS },
        action: (reason) => api.del(`/admin/stories/${story.id}`, { reason }),
        success: 'Story removed',
      }),
    suspendUser: (user) =>
      run({
        title: `Suspend @${user.username}?`,
        message: 'They are signed out everywhere and cannot log in. Their profile, posts and comments disappear for everyone. You can restore the account later.',
        confirmLabel: 'Suspend account',
        tone: 'danger',
        reason: { label: 'Reason (saved in the audit log)', presets: SUSPEND_PRESETS },
        action: (reason) => api.post(`/admin/users/${user.id}/suspend`, { reason }),
        success: 'Account suspended',
      }),
    unsuspendUser: (user) =>
      run({
        title: `Restore @${user.username}?`,
        message: 'They can log in again and their profile and posts come back.',
        confirmLabel: 'Restore account',
        tone: 'success',
        reason: { label: 'Note (optional)', required: false },
        action: (note) => api.post(`/admin/users/${user.id}/unsuspend`, optionalNote(note)),
        success: 'Account restored',
      }),
    setRole: (user, role) =>
      run({
        title: `Make @${user.username} ${role === 'admin' ? 'an Admin' : role === 'reviewer' ? 'a Reviewer' : 'a regular member'}?`,
        message:
          role === 'admin'
            ? 'Admins can do everything here, including suspending people and changing roles. Only give this to people you trust completely.'
            : role === 'reviewer'
              ? 'Reviewers can sign in to this panel to review posts, reports and comments. They cannot suspend people or see private details.'
              : 'They lose access to this panel straight away.',
        confirmLabel: 'Change role',
        tone: role === 'admin' ? 'danger' : 'primary',
        action: () => api.post(`/admin/users/${user.id}/role`, { role }),
        success: 'Role changed',
      }),
    logoutAll: (user) =>
      run({
        title: `Sign @${user.username} out everywhere?`,
        message: 'Every phone and browser they are logged in on is signed out. Use this if a phone was lost or the account may be hacked.',
        confirmLabel: 'Sign out everywhere',
        tone: 'danger',
        reason: { label: 'Reason', presets: ['Lost or stolen phone.', 'Account may be hacked.', 'Requested by the member.'] },
        action: (reason) => api.post(`/admin/users/${user.id}/logout-all`, { reason }),
        success: 'Signed out of all devices',
      }),
    verifyEmail: (user) =>
      run({
        title: 'Mark this email as verified?',
        message: `Only do this if you are sure ${user.email} belongs to this person (for example, they emailed support from it).`,
        confirmLabel: 'Mark verified',
        reason: { label: 'How did you confirm it?', presets: ['They emailed support from this address.', 'Confirmed on a call.'] },
        action: (reason) => api.post(`/admin/users/${user.id}/verify-email`, { reason }),
        success: 'Email marked as verified',
      }),
    clearProfile: (user, what) =>
      run({
        title: what === 'avatar' ? 'Remove profile photo?' : 'Clear bio?',
        message: what === 'avatar' ? 'Their profile photo is deleted. They can upload a new one.' : 'Their bio text is removed. They can write a new one.',
        confirmLabel: 'Remove',
        tone: 'danger',
        reason: { label: 'Reason', presets: ['Inappropriate image.', 'Offensive text.', 'Impersonation.', 'Shares contact details for spam.'] },
        action: (reason) => api.post(`/admin/users/${user.id}/clear-profile`, { [what]: true, reason }),
        success: 'Profile updated',
      }),
    verifyRipple: (post) =>
      run({
        title: 'Confirm this ripple link?',
        message: `You confirm that “${post.title}” really was inspired by the earlier post. It will count towards the ripple and badges.`,
        confirmLabel: 'Confirm link',
        tone: 'success',
        reason: { label: 'Note (optional)', required: false },
        action: (note) => api.post(`/admin/posts/${post.id}/ripple/verify`, optionalNote(note)),
        success: 'Ripple link confirmed',
      }),
    rejectRipple: (post) =>
      run({
        title: 'Reject this ripple link?',
        message: 'The post stays live, but it will not count as inspired by the earlier post. The author is told why.',
        confirmLabel: 'Reject link',
        tone: 'danger',
        reason: { label: 'Reason (the author sees this)', presets: ['Not enough proof it was inspired by that post.', 'The two activities are not related.'] },
        action: (reason) => api.post(`/admin/posts/${post.id}/ripple/reject`, { reason }),
        success: 'Ripple link rejected',
      }),
    resolveReport: (report, action) => {
      const what = { post: 'post', comment: 'comment', story: 'story', user: 'account', problem: 'report' }[report.type];
      const texts = {
        dismiss: ['Dismiss this report?', 'You looked and nothing breaks the rules. Every open report about the same thing is closed too.', 'Dismiss', 'primary', 'No violation found.'],
        resolve: ['Mark as handled?', 'Use this when you dealt with it outside the app (for example, fixed a bug or replied to the person).', 'Mark handled', 'success', 'Handled.'],
        remove: [`Remove this ${what}?`, report.type === 'post' ? 'The post is rejected (hidden) and the author is told why.' : `The ${what} is deleted for good.`, `Remove ${what}`, 'danger', ''],
        suspend: ['Suspend the account?', 'The person is signed out everywhere and cannot log in. Their content disappears for everyone.', 'Suspend', 'danger', ''],
      }[action];
      return run({
        title: texts[0],
        message: texts[1],
        confirmLabel: texts[2],
        tone: texts[3],
        reason: {
          label: action === 'remove' || action === 'suspend' ? 'Reason (the person may see this)' : 'Note (optional)',
          required: action === 'remove' || action === 'suspend' ? false : false,
          initial: texts[4],
          presets: action === 'suspend' ? SUSPEND_PRESETS : action === 'remove' ? REMOVE_PRESETS : undefined,
          hint: action === 'remove' || action === 'suspend' ? 'Leave empty to use the reason the reporter picked.' : undefined,
        },
        action: (note) => api.post(`/admin/reports/${report.id}/resolve`, { action, ...(note && note.length >= 3 && { note }) }),
        success: 'Report closed',
      });
    },
  };
}

// Big media viewer with a thumbnail strip (posts can have up to 6 photos, or a video).
export function MediaViewer({ media, height = 360, hideEmpty = false }) {
  const [i, setI] = useState(0);
  if (!media?.length) {
    if (hideEmpty) return null;
    return (
      <div className="review-media" style={{ minHeight: 200, color: '#999' }}>
        Text-only post
      </div>
    );
  }
  const m = media[Math.min(i, media.length - 1)];
  return (
    <div className="review-media" style={{ minHeight: height }}>
      {m.type === 'video' ? (
        // eslint-disable-next-line jsx-a11y/media-has-caption
        <video key={m.url} src={m.url} poster={m.thumbnailUrl} controls preload="metadata" style={{ maxHeight: height }} />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={m.url} alt="" style={{ maxHeight: height }} />
      )}
      {media.length > 1 && (
        <div className="media-strip">
          {media.map((x, idx) => (
            <button key={x.id ?? idx} type="button" className={idx === i ? 'on' : ''} onClick={() => setI(idx)} aria-label={`Show item ${idx + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.type === 'video' ? x.thumbnailUrl : x.url} alt="" />
              {x.type === 'video' && (
                <span style={{ position: 'absolute' }}>
                  <Play size={12} />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      {m.type === 'video' && m.durationMs && (
        <span className="badge" style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(0,0,0,.6)', color: '#fff' }}>
          <Film size={12} /> {Math.round(m.durationMs / 1000)}s
        </span>
      )}
    </div>
  );
}

export function AuthorLine({ user, isAdmin, sub }) {
  return <Person user={user} isAdmin={isAdmin} sub={sub} />;
}
