import type {
  ApiChat,
  ApiChatFolder,
  ApiMessage,
  ApiUser,
} from '../types';

const CLOUD_DEMO_API = 'https://tianshu-demo-api.tianshu-moewawa.workers.dev';

function getApiBase(): string | undefined {
  const envUrl = (import.meta as any)?.env?.VITE_TIANSHU_API_URL;
  if (typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (typeof self !== 'undefined' && self.location) {
    const host = self.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return 'http://127.0.0.1:18080';
    }
  }
  return CLOUD_DEMO_API;
}

export interface TianshuBootstrapPayload {
  ok: boolean;
  sandbox_mode: boolean;
  persisted: boolean;
  auth_plane: string;
  self_id: string;
  ordered_chat_ids: string[];
  ordered_pinned_ids: string[];
  users: Record<string, ApiUser>;
  chats: Record<string, ApiChat>;
  folders: ApiChatFolder[];
  last_messages_by_chat_id: Record<string, ApiMessage>;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T | undefined> {
  const base = getApiBase();
  if (!base) return undefined;
  try {
    const resp = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Channel': 'web',
        ...(init?.headers || {}),
      },
    });
    if (!resp.ok) return undefined;
    return (await resp.json()) as T;
  } catch {
    return undefined;
  }
}

export function fetchClientBootstrap(): Promise<TianshuBootstrapPayload | undefined> {
  return fetchJson<TianshuBootstrapPayload>('/api/v1/client/bootstrap');
}

export async function fetchClientMessages(chatId: string): Promise<ApiMessage[] | undefined> {
  const data = await fetchJson<{ ok: boolean; messages: ApiMessage[] }>(
    `/api/v1/client/chats/${encodeURIComponent(chatId)}/messages`,
  );
  return data?.ok ? data.messages : undefined;
}

export async function postClientMessage(chatId: string, text: string): Promise<ApiMessage | undefined> {
  const data = await fetchJson<{ ok: boolean; message: ApiMessage }>(
    `/api/v1/client/chats/${encodeURIComponent(chatId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    },
  );
  return data?.ok ? data.message : undefined;
}

export async function postClientMarkRead(chatId: string): Promise<boolean> {
  const data = await fetchJson<{ ok: boolean }>(
    `/api/v1/client/chats/${encodeURIComponent(chatId)}/read`,
    { method: 'POST', body: '{}' },
  );
  return Boolean(data?.ok);
}
