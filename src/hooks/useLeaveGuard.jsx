import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { toAppPath } from '../utils/appPath';

/**
 * Reusable "unsaved work" leave guard with the app's centred warning modal.
 *
 * While `when` is true, these actions ask for confirmation first:
 *   - Browser Back button                     → custom modal
 *   - Any in-app link (nav drawer, navbar…)   → custom modal
 *   - Refresh (F5 / Ctrl+R / reload button) or closing the tab → the browser's own
 *     "Leave site?" prompt
 *
 * Usage:
 *   const leaveGuard = useLeaveGuard({ label: 'registration' });
 *
 *   // ask before an in-page action (Start New, Go to Listing…)
 *   leaveGuard.confirm({
 *     title: 'Cancel Current Registration?',
 *     description: 'Do you want to cancel the current registration and start a new one?',
 *     confirmLabel: 'Yes, Start New',
 *     onConfirm: performReset,
 *   });
 *
 *   leaveGuard.leaveTo('/vehicle-entry-operator/vehicle-listing'); // navigate without asking (e.g. after submit)
 *   leaveGuard.allowLeave();                                         // stop guarding before your own navigate()
 *
 *   return (<>… {leaveGuard.dialog}</>);
 *
 * Options:
 *   when          guard active? (default true)
 *   label         noun used in the messages, e.g. 'registration', 're-entry', 'weighbridge transaction'
 *   fallbackPath  where "Back" goes if there is no earlier page in history
 *   allowPaths    link paths that may be opened without asking
 */
export function useLeaveGuard({
  when = true,
  label = 'current work',
  fallbackPath = '/',
  allowPaths = [],
} = {}) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(null); // { title, description, confirmLabel, onConfirm }
  const exitingRef = useRef(false);
  const allowPathsRef = useRef(allowPaths);
  allowPathsRef.current = allowPaths;

  const allowLeave = useCallback(() => {
    exitingRef.current = true;
  }, []);

  const leaveTo = useCallback(
    (path, options) => {
      exitingRef.current = true;
      navigate(path, options);
    },
    [navigate]
  );

  const confirm = useCallback((action) => setPending(action), []);

  useEffect(() => {
    if (!when) return undefined;
    exitingRef.current = false;

    // One extra history entry so the Back button lands on us first.
    // (Checked so React StrictMode's double effect run doesn't push twice.)
    if (!window.history.state?.uwsLeaveGuard) {
      window.history.pushState(
        { ...(window.history.state || {}), uwsLeaveGuard: true },
        '',
        window.location.href
      );
    }

    const handleBeforeUnload = (e) => {
      if (exitingRef.current) return undefined;
      e.preventDefault();
      e.returnValue = '';
      return '';
    };

    const handlePopState = () => {
      if (exitingRef.current) return;
      window.history.pushState(
        { ...(window.history.state || {}), uwsLeaveGuard: true },
        '',
        window.location.href
      );
      setPending({
        title: 'Leave This Page?',
        description: `Do you want to cancel the current ${label} and go back?`,
        confirmLabel: 'Yes, Go Back',
        onConfirm: () => {
          exitingRef.current = true;
          // [earlier page, this page, guard] → back two entries; else use the fallback.
          if (window.history.length > 2) window.history.go(-2);
          else navigate(fallbackPath, { replace: true });
        },
      });
    };

    const handleLinkClick = (e) => {
      if (exitingRef.current) return;
      const anchor = e.target.closest?.('a[href]');
      if (!anchor) return;
      const href = toAppPath(anchor.getAttribute('href'));
      if (!href || href.startsWith('#') || anchor.target === '_blank') return;
      if (href === toAppPath(window.location.pathname)) return;
      if (allowPathsRef.current.includes(href)) {
        exitingRef.current = true;
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      setPending({
        title: `Cancel Current ${capitalize(label)}?`,
        description: `Do you want to cancel the current ${label} and leave this page?`,
        confirmLabel: 'Yes, Leave',
        onConfirm: () => {
          exitingRef.current = true;
          navigate(href);
        },
      });
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('click', handleLinkClick, true);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('click', handleLinkClick, true);
    };
  }, [when, label, fallbackPath, navigate]);

  const dialog = (
    <ConfirmModal
      open={Boolean(pending)}
      onClose={() => setPending(null)}
      onConfirm={() => {
        const fn = pending?.onConfirm;
        setPending(null);
        fn?.();
      }}
      icon={pending?.icon || 'warning'}
      variant={pending?.variant || 'warning'}
      title={pending?.title || ''}
      description={pending?.description || ''}
      confirmLabel={pending?.confirmLabel || 'Confirm'}
      cancelLabel={pending?.cancelLabel || 'Stay on Page'}
    />
  );

  return { confirm, allowLeave, leaveTo, dialog };
}

function capitalize(text) {
  return String(text)
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}
