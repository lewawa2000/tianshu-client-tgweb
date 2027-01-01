import type {
  ApiChat,
  ApiChatFolder,
  ApiMessage,
  ApiUser,
} from '../types';

export const TIANSHU_SELF_ID = '100001';

export const TIANSHU_NOW_SEC = Math.floor(Date.now() / 1000);

export const TIANSHU_USERS: Record<string, ApiUser> = {
  [TIANSHU_SELF_ID]: {
    id: TIANSHU_SELF_ID,
    isMin: false,
    isSelf: true,
    isPremium: true,
    type: 'userTypeRegular',
    firstName: '阿星',
    lastName: '(C1)',
    phoneNumber: '8613800000001',
    usernames: [{ username: 'tianshu_axing', isActive: true, isEditable: true }],
    hasUsername: true,
  },
  '100002': {
    id: '100002',
    isMin: false,
    isContact: true,
    type: 'userTypeRegular',
    firstName: '苏苏',
    phoneNumber: '8613800000002',
    usernames: [{ username: 'susu_e2ee', isActive: true }],
    hasUsername: true,
  },
  '100003': {
    id: '100003',
    isMin: false,
    isVerified: true,
    type: 'userTypeBot',
    firstName: '天枢官方助手',
    phoneNumber: '',
    usernames: [{ username: 'tianshu_helper_bot', isActive: true }],
    hasUsername: true,
    botPlaceholder: '输入指令...',
  },
};

export const TIANSHU_CHATS: Record<string, ApiChat> = {
  [TIANSHU_SELF_ID]: {
    id: TIANSHU_SELF_ID,
    type: 'chatTypePrivate',
    title: 'Saved Messages',
    isProtected: false,
  },
  '100002': {
    id: '100002',
    type: 'chatTypePrivate',
    title: '苏苏',
    unreadCount: 2,
    lastReadInboxMessageId: 101,
    lastReadOutboxMessageId: 102,
  },
  '-10010001': {
    id: '-10010001',
    type: 'chatTypeSuperGroup',
    title: '天枢星航大群',
    membersCount: 5214,
    unreadCount: 12,
    usernames: [{ username: 'tianshu_starship', isActive: true }],
    hasUsername: true,
  },
  '-10010002': {
    id: '-10010002',
    type: 'chatTypeChannel',
    title: '墨白专栏',
    membersCount: 18420,
    isVerified: true,
    unreadCount: 3,
    usernames: [{ username: 'mobai_notes', isActive: true }],
    hasUsername: true,
  },
  '-10010003': {
    id: '-10010003',
    type: 'chatTypeChannel',
    title: '天枢产品公告',
    membersCount: 42300,
    isVerified: true,
    usernames: [{ username: 'tianshu_news', isActive: true }],
    hasUsername: true,
  },
  '100003': {
    id: '100003',
    type: 'chatTypePrivate',
    title: '天枢官方助手',
    isVerified: true,
  },
};

export const TIANSHU_FOLDERS: ApiChatFolder[] = [
  {
    id: 2,
    title: { text: '私聊' },
    contacts: true,
    nonContacts: true,
    includedChatIds: ['100002'],
    excludedChatIds: [],
    pinnedChatIds: ['100002'],
  },
  {
    id: 3,
    title: { text: '群组' },
    groups: true,
    includedChatIds: ['-10010001'],
    excludedChatIds: [],
    pinnedChatIds: [],
  },
  {
    id: 4,
    title: { text: '频道' },
    broadcasts: true,
    includedChatIds: ['-10010002', '-10010003'],
    excludedChatIds: [],
    pinnedChatIds: [],
  },
  {
    id: 5,
    title: { text: '机器人' },
    bots: true,
    includedChatIds: ['100003'],
    excludedChatIds: [],
    pinnedChatIds: [],
  },
];

export const TIANSHU_MESSAGES: Record<string, Record<number, ApiMessage>> = {
  '100002': {
    101: {
      id: 101,
      chatId: '100002',
      senderId: '100002',
      isOutgoing: false,
      date: TIANSHU_NOW_SEC - 360,
      content: {
        text: {
          text: '嗨！新版前端已经直接接上官方开源 Web A 了，界面和动效跟原生完全一致。',
        },
      },
    },
    102: {
      id: 102,
      chatId: '100002',
      senderId: TIANSHU_SELF_ID,
      isOutgoing: true,
      date: TIANSHU_NOW_SEC - 240,
      content: {
        text: {
          text: '收到！所有数据走天枢独立适配器，和服务端核心保持物理隔离。',
        },
      },
    },
    103: {
      id: 103,
      chatId: '100002',
      senderId: '100002',
      isOutgoing: false,
      date: TIANSHU_NOW_SEC - 120,
      content: {
        text: {
          text: '晚上把语音和群组联调也过一遍吧。',
        },
      },
    },
  },
  '-10010001': {
    201: {
      id: 201,
      chatId: '-10010001',
      senderId: '100002',
      isOutgoing: false,
      date: TIANSHU_NOW_SEC - 600,
      content: {
        text: {
          text: '欢迎来到天枢星航大群，当前在线 5,214 人。',
        },
      },
    },
  },
  '-10010002': {
    301: {
      id: 301,
      chatId: '-10010002',
      isOutgoing: false,
      date: TIANSHU_NOW_SEC - 900,
      viewsCount: 4820,
      content: {
        text: {
          text: '第 12 期架构随笔：如何在 GPLv3 客户端与闭源商业核心之间划清协议边界。',
        },
      },
    },
  },
  '-10010003': {
    401: {
      id: 401,
      chatId: '-10010003',
      isOutgoing: false,
      date: TIANSHU_NOW_SEC - 1800,
      viewsCount: 15600,
      content: {
        text: {
          text: '天枢客户端已完成 Telegram Web A v13.0.9 基线接入，后续持续同步上游体验更新。',
        },
      },
    },
  },
  '100003': {
    501: {
      id: 501,
      chatId: '100003',
      senderId: '100003',
      isOutgoing: false,
      date: TIANSHU_NOW_SEC - 1200,
      content: {
        text: {
          text: '你好！我是天枢官方助手，点击菜单即可查看常用指令。',
        },
      },
    },
  },
};
