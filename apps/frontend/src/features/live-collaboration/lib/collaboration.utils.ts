import { isAxiosError } from 'axios';
export function collaborationError(error: unknown) {
  const message = isAxiosError<{ message?: string | string[] }>(error)
    ? error.response?.data.message
    : undefined;
  return Array.isArray(message)
    ? message.join(' ')
    : typeof message === 'string'
      ? message
      : 'Unable to complete this action. Please try again.';
}
export const watDay = (date = new Date()) =>
  new Date(date.getTime() + 3600_000).toISOString().slice(0, 10);
export const watDate = (date: string) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Lagos',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
export const watTime = (date: string) =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Lagos',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(date));

export function requestError(error: unknown) {
  const message = isAxiosError<{ message?: string | string[] }>(error)
    ? error.response?.data.message
    : undefined;
  return Array.isArray(message)
    ? message.join(' ')
    : message || 'Unable to complete this request. Please try again.';
}
