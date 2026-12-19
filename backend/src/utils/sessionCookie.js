import crypto from 'node:crypto';
import config from '../config/env.js';

export const SESSION_COOKIE = 'nyakabaya_session';
export const IDLE_TIMEOUT_MS = 10 * 60 * 1000;
export const SESSION_COOKIE_MAX_AGE_MS = 12 * 60 * 1000;

export function generateSessionId() {
  return crypto.randomBytes(32).toString('hex');
}

function parseCookies(header = '') {
  return header.split(';').reduce((cookies, part) => {
    const index = part.indexOf('=');
    if (index === -1) return cookies;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) cookies[name] = decodeURIComponent(value);
    return cookies;
  }, {});
}

export function readSessionCookie(req) {
  return parseCookies(req.headers.cookie)[SESSION_COOKIE] || null;
}

function baseOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.env === 'production',
    path: '/',
  };
}

export function setSessionCookie(res, sessionId, maxAge = SESSION_COOKIE_MAX_AGE_MS) {
  res.cookie(SESSION_COOKIE, sessionId, { ...baseOptions(), maxAge });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, baseOptions());
}
