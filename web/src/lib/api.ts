import { Brief, Instrument, WatchlistItem } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new Error('Could not reach the server. Please try again in a moment.');
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.status === 204 ? (undefined as T) : response.json();
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    // Nest sends validation messages as an array
    const { message } = await response.json();
    return Array.isArray(message) ? message.join('. ') : String(message);
  } catch {
    return `Request failed (${response.status})`;
  }
}

export function getInstruments(): Promise<Instrument[]> {
  return request('/instruments');
}

export function getWatchlist(): Promise<WatchlistItem[]> {
  return request('/watchlist');
}

export function addToWatchlist(symbol: string): Promise<WatchlistItem> {
  return request('/watchlist', { method: 'POST', body: JSON.stringify({ symbol }) });
}

export function removeFromWatchlist(symbol: string): Promise<void> {
  return request(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });
}

export function getBrief(date?: string): Promise<Brief> {
  return request(date ? `/brief?date=${encodeURIComponent(date)}` : '/brief');
}
