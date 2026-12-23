import React, { useEffect, useRef, useState } from 'react';
import { DEMO_NOTIFICATIONS } from '../../models/notificationModel';
import { Icon } from './Icon';

export function NotificationsMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(DEMO_NOTIFICATIONS);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const containerRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
  };

  const handleItemClick = (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, unread: false } : item))
    );
  };

  const visibleItems =
    filter === 'unread' ? notifications.filter((n) => n.unread) : notifications;

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="h-9 px-2.5 rounded-none border border-border-subtle bg-surface-bright hover:bg-surface-low flex items-center gap-1.5 text-ink-secondary hover:text-ink-primary transition-colors duration-state ease-state"
        aria-label="Notifications"
        aria-expanded={isOpen}
        title="Notifications"
      >
        <Icon name="notifications" size={19} />
        {unreadCount > 0 && (
          <span className="h-5 min-w-[20px] px-1.5 rounded-none bg-primary-container text-primary-container-foreground font-mono text-mono-sm font-semibold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 mt-1.5 w-[330px] sm:w-[370px] bg-surface-bright border border-ink-primary rounded-none shadow-[0_12px_32px_rgba(15,23,42,0.24)] z-50 animate-surface-enter"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-primary bg-primary text-primary-foreground flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Icon name="notifications" size={18} />
              <span className="font-display text-label-lg font-bold uppercase tracking-wide">
                NOTIFICATIONS
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="h-7 px-2.5 rounded-none border border-primary-foreground/30 bg-primary-foreground/10 hover:bg-primary-foreground/20 text-label-sm uppercase text-primary-foreground transition-colors duration-state ease-state"
              >
                Mark Read
              </button>
              <button
                type="button"
                onClick={() => setFilter((f) => (f === 'all' ? 'unread' : 'all'))}
                className={`h-7 px-2.5 rounded-none border text-label-sm uppercase transition-colors duration-state ease-state ${
                  filter === 'unread'
                    ? 'border-primary-foreground bg-surface-bright text-primary font-bold'
                    : 'border-primary-foreground/30 bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground'
                }`}
              >
                {filter === 'all' ? 'All' : 'Unread'}
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-[320px] overflow-y-auto divide-y divide-border-subtle">
            {visibleItems.length === 0 ? (
              <div className="px-4 py-8 text-center text-body-sm text-ink-secondary">
                No unread notifications.
              </div>
            ) : (
              visibleItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.unread}
                  onClick={() => item.unread && handleItemClick(item.id)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-2.5 ${
                    item.unread
                      ? 'bg-surface cursor-pointer'
                      : 'bg-surface-bright cursor-default'
                  }`}
                >
                  <Icon
                    name={item.unread ? 'notifications_active' : 'notifications_none'}
                    size={18}
                    className={`shrink-0 mt-0.5 ${
                      item.unread ? 'text-primary' : 'text-ink-secondary/60'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-title-md font-bold text-ink-primary">{item.title}</span>
                      <span className="font-mono text-mono-sm text-ink-secondary shrink-0">
                        {item.time}
                      </span>
                    </div>
                    <p className="text-body-sm text-ink-secondary mt-0.5 break-words">
                      {item.description}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
