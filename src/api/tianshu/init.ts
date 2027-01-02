import type {
  ApiChat,
  ApiChatFolder,
  ApiInitialArgs,
  ApiMessage,
  ApiOnProgress,
  ApiUser,
  ApiUserStatus,
  OnApiUpdate,
} from '../types';
import type { LocalDb } from '../gramjs/localDb';
import type { MethodArgs, MethodResponse, Methods } from '../gramjs/methods/types';

import { DEFAULT_APP_CONFIG } from '../../limits';
import {
  fetchClientBootstrap,
  fetchClientMessages,
  postClientMarkRead,
  postClientMessage,
} from './httpClient';
import {
  TIANSHU_CHATS,
  TIANSHU_FOLDERS,
  TIANSHU_MESSAGES,
  TIANSHU_SELF_ID,
  TIANSHU_USERS,
} from './seedData';

let onUpdate: OnApiUpdate = () => {};
let nextMsgId = 10000;
let selfId = TIANSHU_SELF_ID;
let orderedChatIds = ['100002', '-10010001', '-10010002', '-10010003', '100003', TIANSHU_SELF_ID];
let orderedPinnedIds = ['100002'];
let chatsState: Record<string, ApiChat> = normalizeChats(structuredClone(TIANSHU_CHATS));
let usersState: Record<string, ApiUser> = structuredClone(TIANSHU_USERS);
let foldersState: ApiChatFolder[] = structuredClone(TIANSHU_FOLDERS);
const messagesState: Record<string, Record<number, ApiMessage>> = structuredClone(TIANSHU_MESSAGES);

function normalizeChats(input: Record<string, ApiChat>): Record<string, ApiChat> {
  const out: Record<string, ApiChat> = {};
  for (const [id, c] of Object.entries(input)) {
    out[id] = { ...c, isListed: true };
  }
  return out;
}

function buildUserStatuses(): Record<string, ApiUserStatus> {
  const now = Math.floor(Date.now() / 1000);
  const statuses: Record<string, ApiUserStatus> = {};
  for (const id of Object.keys(usersState)) {
    statuses[id] = id === '100002' || id === selfId
      ? { type: 'userStatusOnline', expires: now + 3600 }
      : { type: 'userStatusRecently' };
  }
  return statuses;
}

function buildThreadReadStates(): Record<string, { lastReadInboxMessageId?: number; lastReadOutboxMessageId?: number; unreadCount?: number }> {
  const states: Record<string, { lastReadInboxMessageId?: number; lastReadOutboxMessageId?: number; unreadCount?: number }> = {};
  for (const [id, c] of Object.entries(chatsState)) {
    states[id] = {
      lastReadInboxMessageId: c.lastReadInboxMessageId,
      lastReadOutboxMessageId: c.lastReadOutboxMessageId,
      unreadCount: c.unreadCount ?? 0,
    };
  }
  return states;
}

function emit(update: Parameters<OnApiUpdate>[0]) {
  onUpdate(update);
}

function getChatMessages(chatId: string): ApiMessage[] {
  const map = messagesState[chatId] || {};
  return Object.values(map).sort((a, b) => a.id - b.id);
}

async function hydrateFromBackend() {
  const remote = await fetchClientBootstrap();
  if (!remote?.ok) return;
  selfId = remote.self_id;
  orderedChatIds = remote.ordered_chat_ids;
  orderedPinnedIds = remote.ordered_pinned_ids;
  usersState = remote.users;
  chatsState = normalizeChats(remote.chats);
  foldersState = remote.folders;
  for (const [chatId, msg] of Object.entries(remote.last_messages_by_chat_id || {})) {
    messagesState[chatId] = messagesState[chatId] || {};
    messagesState[chatId][msg.id] = msg;
  }
  // Pre-hydrate full history for pinned/first chats so first open renders instantly with no spinner
  const preloadIds = Array.from(new Set([...orderedPinnedIds, ...orderedChatIds.slice(0, 2)]));
  await Promise.all(preloadIds.map(async (chatId) => {
    const msgs = await fetchClientMessages(chatId);
    if (msgs?.length) {
      messagesState[chatId] = {};
      for (const m of msgs) messagesState[chatId][m.id] = m;
    }
  }));
}

export function initApi(_onUpdate: OnApiUpdate, _initialArgs: ApiInitialArgs, _initialLocalDb?: LocalDb) {
  onUpdate = _onUpdate;

  // Boot straight into Tianshu sandbox session (no Telegram production DCs).
  return hydrateFromBackend().finally(() => {
    emit({ '@type': 'updateApiReady' });
    emit({ '@type': 'updateConnectionState', connectionState: 'connectionStateReady' });
    emit({ '@type': 'updateAuthorizationState', authorizationState: 'authorizationStateReady' });
    emit({ '@type': 'updateCurrentUser', currentUser: usersState[selfId] });
    emit({ '@type': 'updateUsers', users: usersState });
    emit({ '@type': 'updateChats', chats: chatsState });
    emit({
      '@type': 'updateChatFolders',
      orderedIds: [0, ...foldersState.map((f) => f.id)],
      byId: Object.fromEntries(foldersState.map((f) => [f.id, f])),
    } as Parameters<OnApiUpdate>[0]);

    for (const chatId of orderedChatIds) {
      const list = getChatMessages(chatId);
      for (const msg of list) {
        emit({ '@type': 'newMessage', id: msg.id, chatId, message: msg });
      }
    }
  });
}

export function cancelApiProgress(progressCallback: ApiOnProgress) {
  progressCallback.isCanceled = true;
  progressCallback.abortController?.abort();
}

export async function callApi<T extends keyof Methods>(
  fnName: T,
  ...args: MethodArgs<T>
): Promise<Awaited<MethodResponse<T>>> {
  const params = (args[0] ?? {}) as Record<string, any>;

  switch (fnName) {
    case 'fetchCurrentUser':
      return {
        user: usersState[selfId],
        userFullInfo: { bio: '天枢沙盒演示账号（方案 A · Web A v13.0.9）' },
      } as Awaited<MethodResponse<T>>;

    case 'fetchChats': {
      const lastMessageByChatId: Record<string, number> = {};
      const messages: ApiMessage[] = [];
      for (const id of orderedChatIds) {
        const list = getChatMessages(id);
        if (list.length) {
          const last = list[list.length - 1];
          lastMessageByChatId[id] = last.id;
          messages.push(last);
        }
      }
      return {
        chatIds: orderedChatIds,
        chats: orderedChatIds.map((id) => chatsState[id]).filter(Boolean),
        users: Object.values(usersState),
        userStatusesById: buildUserStatuses(),
        draftsById: {},
        aiStylesById: {},
        orderedPinnedIds,
        totalChatCount: orderedChatIds.length,
        lastMessageByChatId,
        messages,
        notifyExceptionById: {},
        nextOffsetId: undefined,
        nextOffsetPeerId: undefined,
        nextOffsetDate: undefined,
        isFullyLoaded: true,
        isLastPage: true,
        threadReadStatesById: buildThreadReadStates(),
        threadInfos: [],
      } as unknown as Awaited<MethodResponse<T>>;
    }

    case 'fetchPinnedDialogs':
      return {
        chats: orderedPinnedIds.map((id) => chatsState[id]).filter(Boolean),
        users: [],
        orderedPinnedIds,
      } as unknown as Awaited<MethodResponse<T>>;

    case 'fetchChatFolders':
      return {
        byId: Object.fromEntries(foldersState.map((f) => [f.id, f])),
        orderedIds: [0, ...foldersState.map((f) => f.id)],
      } as unknown as Awaited<MethodResponse<T>>;

    case 'fetchRecommendedChatFolders':
      return [] as unknown as Awaited<MethodResponse<T>>;

    case 'fetchMessages': {
      const chatId = String(params.chat?.id ?? params.chatId ?? '');
      const remoteMsgs = await fetchClientMessages(chatId);
      if (remoteMsgs?.length) {
        messagesState[chatId] = {};
        for (const m of remoteMsgs) messagesState[chatId][m.id] = m;
      }
      const messages = getChatMessages(chatId);
      const lastMsg = messages[messages.length - 1];
      if (lastMsg && chatsState[chatId]) {
        chatsState[chatId] = {
          ...chatsState[chatId],
          lastReadInboxMessageId: Math.max(chatsState[chatId].lastReadInboxMessageId ?? 0, lastMsg.id),
          lastReadOutboxMessageId: Math.max(chatsState[chatId].lastReadOutboxMessageId ?? 0, lastMsg.id),
        };
      }
      return {
        messages,
        users: Object.values(usersState),
        chats: Object.values(chatsState),
        topics: [],
        count: messages.length,
        repliesThreadInfos: [],
        threadReadStatesById: buildThreadReadStates(),
        userStatusesById: buildUserStatuses(),
      } as unknown as Awaited<MethodResponse<T>>;
    }

    case 'fetchChat': {
      const chatId = String(params.chatId ?? params.userId ?? '');
      return chatsState[chatId]
        ? ({ chat: chatsState[chatId] } as unknown as Awaited<MethodResponse<T>>)
        : (undefined as unknown as Awaited<MethodResponse<T>>);
    }

    case 'fetchFullChat': {
      const chatId = String(params.id ?? params.chat?.id ?? '');
      const chat = chatsState[chatId];
      return {
        fullInfo: {
          about: chat?.type === 'chatTypeChannel'
            ? '天枢沙盒频道（由独立适配器驱动）'
            : '天枢沙盒会话（零直连外部服务器）',
          membersCount: chat?.membersCount,
        },
        users: Object.values(usersState),
        chats: Object.values(chatsState),
        userStatusesById: buildUserStatuses(),
      } as unknown as Awaited<MethodResponse<T>>;
    }

    case 'fetchFullUser': {
      const targetUser = usersState[String(params.id ?? selfId)] ?? usersState[selfId];
      return {
        user: targetUser,
        fullInfo: { bio: '天枢沙盒用户档案' },
        users: targetUser ? [targetUser] : [],
        chats: [],
        userStatusesById: buildUserStatuses(),
      } as unknown as Awaited<MethodResponse<T>>;
    }

    case 'sendMessage': {
      const chatId = String(params.chat?.id ?? '');
      const text = String(params.text ?? '');
      const remoteMsg = await postClientMessage(chatId, text);
      const msg: ApiMessage = remoteMsg ?? {
        id: nextMsgId++,
        chatId,
        senderId: selfId,
        isOutgoing: true,
        date: Math.floor(Date.now() / 1000),
        content: { text: { text } },
      };
      messagesState[chatId] = messagesState[chatId] || {};
      messagesState[chatId][msg.id] = msg;
      emit({ '@type': 'newMessage', id: msg.id, chatId, message: msg });
      return msg as unknown as Awaited<MethodResponse<T>>;
    }

    case 'markMessageListRead': {
      const chatId = String(params.chat?.id ?? '');
      await postClientMarkRead(chatId);
      if (chatsState[chatId]) {
        chatsState[chatId] = { ...chatsState[chatId], unreadCount: 0 };
        emit({ '@type': 'updateChat', id: chatId, chat: { unreadCount: 0 } });
      }
      return undefined as Awaited<MethodResponse<T>>;
    }

    case 'fetchAppConfig':
      return DEFAULT_APP_CONFIG as unknown as Awaited<MethodResponse<T>>;

    case 'fetchConfig':
      return undefined as Awaited<MethodResponse<T>>;

    case 'fetchPinnedMessages':
    case 'fetchScheduledHistory':
      return {
        messages: [],
        users: [],
        chats: [],
        count: 0,
      } as unknown as Awaited<MethodResponse<T>>;

    case 'fetchAvailableReactions':
      return [] as unknown as Awaited<MethodResponse<T>>;

    case 'fetchSendAs':
      return [] as unknown as Awaited<MethodResponse<T>>;

    case 'fetchSponsoredMessages':
      return { messages: [] } as unknown as Awaited<MethodResponse<T>>;

    case 'fetchTopUsers':
      return { users: [], ids: [] } as unknown as Awaited<MethodResponse<T>>;

    case 'destroy':
      return undefined as Awaited<MethodResponse<T>>;

    default:
      return undefined as Awaited<MethodResponse<T>>;
  }
}
