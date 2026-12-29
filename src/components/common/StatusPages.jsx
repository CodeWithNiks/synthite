import React from 'react';
import { useNavigate } from 'react-router-dom';
import pageNotFoundImg from '../../assets/page-not-found.svg';
import restrictedAccessImg from '../../assets/restricted-access.svg';
import { Button } from './Button';

/**
 * Simple status screens: illustration, title, one line and a "Go to Home" button.
 * No card around them, no extra details.
 *
 *   <PageNotFound />   <RestrictedAccess />   <UnderDevelopment title="Dashboard" /> (UnderDevelopment.jsx)
 */
export function StatusMessage({ img, alt, title, message, homePath = '/' }) {
  const navigate = useNavigate();
  return (
    <div className="flex-1 w-full flex flex-col items-center justify-center text-center px-6 py-10 animate-surface-enter">
      <img
        src={img}
        alt={alt}
        className="w-full max-w-[340px] h-auto select-none pointer-events-none"
        draggable="false"
      />
      <h1 className="mt-5 font-display text-headline-lg font-bold text-ink-primary">{title}</h1>
      <p className="mt-1.5 text-body-sm text-ink-secondary">{message}</p>
      <Button variant="primary" icon="home" className="mt-5" onClick={() => navigate(homePath)}>
        Go to Home
      </Button>
    </div>
  );
}

export function PageNotFound({ homePath }) {
  return (
    <StatusMessage
      img={pageNotFoundImg}
      alt="Page not found"
      title="Page Not Found"
      message="This page does not exist."
      homePath={homePath}
    />
  );
}

export function RestrictedAccess({ homePath }) {
  return (
    <StatusMessage
      img={restrictedAccessImg}
      alt="Restricted access"
      title="Restricted Access"
      message="You don't have access to this page."
      homePath={homePath}
    />
  );
}
