import { SupportChannel, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SessionUser } from "@/lib/auth";

export function channelForRole(role: UserRole): SupportChannel | null {
  if (role === "DRIVER") return "DRIVER";
  if (role === "PHARMACY_STAFF" || role === "PHARMACY_ADMIN") return "PHARMACY";
  return null;
}

export function rolesForChannel(channel: SupportChannel): UserRole[] {
  return channel === "DRIVER"
    ? ["DRIVER"]
    : ["PHARMACY_STAFF", "PHARMACY_ADMIN"];
}

export function isValidParticipantForChannel(
  channel: SupportChannel,
  role: UserRole
) {
  return rolesForChannel(channel).includes(role);
}

export async function canAccessConversation(
  user: SessionUser,
  conversationId: string
) {
  const conversation = await prisma.supportConversation.findUnique({
    where: { id: conversationId },
    include: {
      participant: {
        select: {
          id: true,
          role: true,
          firstName: true,
          lastName: true,
          pharmacyId: true,
        },
      },
    },
  });
  if (!conversation) return null;

  if (user.role === "SUPER_ADMIN") return conversation;
  if (conversation.participantId === user.id) return conversation;
  return null;
}

export async function markConversationRead(
  user: SessionUser,
  conversationId: string
) {
  const conversation = await canAccessConversation(user, conversationId);
  if (!conversation) return;

  const now = new Date();
  if (user.role === "SUPER_ADMIN") {
    await prisma.supportConversation.update({
      where: { id: conversationId },
      data: { adminLastReadAt: now },
    });
  } else {
    await prisma.supportConversation.update({
      where: { id: conversationId },
      data: { participantLastReadAt: now },
    });
  }
}

export async function countUnreadForUser(user: SessionUser) {
  if (user.role === "SUPER_ADMIN") {
    const conversations = await prisma.supportConversation.findMany({
      select: {
        id: true,
        adminLastReadAt: true,
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { createdAt: true, senderId: true },
        },
      },
    });
    return conversations.filter((c) => {
      const last = c.messages[0];
      if (!last || last.senderId === user.id) return false;
      if (!c.adminLastReadAt) return true;
      return last.createdAt > c.adminLastReadAt;
    }).length;
  }

  const channel = channelForRole(user.role);
  if (!channel) return 0;

  const conversation = await prisma.supportConversation.findUnique({
    where: {
      channel_participantId: {
        channel,
        participantId: user.id,
      },
    },
    select: {
      participantLastReadAt: true,
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { createdAt: true, senderId: true },
      },
    },
  });
  if (!conversation) return 0;
  const last = conversation.messages[0];
  if (!last || last.senderId === user.id) return 0;
  if (!conversation.participantLastReadAt) return 1;
  return last.createdAt > conversation.participantLastReadAt ? 1 : 0;
}

export async function getOrCreateMine(user: SessionUser) {
  const channel = channelForRole(user.role);
  if (!channel) {
    const err = new Error("Support chat is not available for this role") as Error & {
      status?: number;
    };
    err.status = 403;
    throw err;
  }

  return prisma.supportConversation.upsert({
    where: {
      channel_participantId: {
        channel,
        participantId: user.id,
      },
    },
    create: {
      channel,
      participantId: user.id,
    },
    update: {},
    include: {
      participant: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          role: true,
          pharmacyId: true,
          pharmacy: { select: { id: true, name: true } },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: {
            select: { id: true, firstName: true, lastName: true, role: true },
          },
        },
      },
    },
  });
}

export function serializeConversation(
  conversation: {
    id: string;
    channel: SupportChannel;
    participantId: string;
    updatedAt: Date;
    createdAt: Date;
    adminLastReadAt?: Date | null;
    participantLastReadAt?: Date | null;
    unreadCount?: number;
    participant: {
      id: string;
      firstName: string;
      lastName: string;
      role: UserRole;
      pharmacyId?: string | null;
      pharmacy?: { id: string; name: string } | null;
    };
    messages?: Array<{
      id: string;
      body: string;
      createdAt: Date;
      senderId: string;
      sender?: {
        id: string;
        firstName: string;
        lastName: string;
        role: UserRole;
      };
    }>;
  }
) {
  const last = conversation.messages?.[0];
  return {
    id: conversation.id,
    channel: conversation.channel,
    participantId: conversation.participantId,
    updatedAt: conversation.updatedAt,
    createdAt: conversation.createdAt,
    participant: conversation.participant,
    unreadCount: conversation.unreadCount ?? 0,
    lastMessage: last
      ? {
          id: last.id,
          body: last.body,
          createdAt: last.createdAt,
          senderId: last.senderId,
          sender: last.sender,
        }
      : null,
  };
}
