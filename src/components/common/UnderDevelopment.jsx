import React from 'react';
import { StatusMessage } from './StatusPages';
import underDevelopmentImg from '../../assets/under-development.png';

/**
 * Common "Page Under Development" placeholder — illustration, title, one line and a
 * "Go to Home" button, no card around it. Drop it inside any page's <main>:
 *
 *   <UnderDevelopment title="Dashboard" />
 */
export function UnderDevelopment({ title = 'Page Under Development', message = 'This page is under development.', homePath }) {
  return <StatusMessage img={underDevelopmentImg} alt="Page under development" title={title} message={message} homePath={homePath} />;
}
