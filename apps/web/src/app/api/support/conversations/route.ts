import { NextRequest } from "next/server";
import { SupportChannel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import {
  getOrCreateMine,
  isValidParticipantForChannel,
  rolesForChannel,
  serializeConversation,
} from "@/lib/support";

export async function GET(req: NextRequest) {
  const mine = req.nextUrl.searchParams.get("mine");
  if (mine === "1" || mine === "true") {
    return withAuth(
      req,
      ["DRIVER", "PHARMACY_STAFF", "PHARMACY_ADMIN"],
      async (user) => {
        const conversation = await getOrCreateMine(user);
        return jsonOk({ conversation: serializeConversation(conversation) });
      }
    );
  }

  return withAuth(req, ["SUPER_ADMIN"], async (user) => {
    const channelParam = req.nextUrl.searchParams.get("channel");
    if (channelParam !== "DRIVER" && channelParam !== "PHARMACY") {
      return jsonError("channel must be DRIVER or PHARMACY");
    }
    const channel = channelParam as SupportChannel;
    const roles = rolesForChannel(channel);

    const [participants, conversations] = await Promise.all([
      prisma.user.findMany({
        where: { role: { in: roles }, active: true },
        orderBy: [{ role: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
        select: {
          id: true,
          firstName: true,
          lastName: true,
          role: true,
          pharmacyId: true,
          pharmacy: { select: { id: true, name: true } },
        },
      }),
      prisma.supportConversation.findMany({
        where: { channel },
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
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  role: true,
                },
              },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    return jsonOk({
      participants,
      conversations: conversations.map((c) => {
        const last = c.messages[0];
        const unread =
          last &&
          last.senderId !== user.id &&
          (!c.adminLastReadAt || last.createdAt > c.adminLastReadAt)
            ? 1
            : 0;
        return serializeConversation({ ...c, unreadCount: unread });
      }),
    });
  });
}

export async function POST(req: NextRequest) {
  return withAuth(req, ["SUPER_ADMIN"], async () => {
    const body = await req.json();
    const channel = body.channel as SupportChannel;
    const participantId = String(body.participantId || "");

    if (channel !== "DRIVER" && channel !== "PHARMACY") {
      return jsonError("channel must be DRIVER or PHARMACY");
    }
    if (!participantId) return jsonError("participantId is required");

    const participant = await prisma.user.findUnique({
      where: { id: participantId },
      select: {
        id: true,
        role: true,
        active: true,
        firstName: true,
        lastName: true,
        pharmacyId: true,
        pharmacy: { select: { id: true, name: true } },
      },
    });
    if (!participant || !participant.active) {
      return jsonError("Participant not found", 404);
    }
    if (!isValidParticipantForChannel(channel, participant.role)) {
      return jsonError("Participant does not match channel", 400);
    }

    const conversation = await prisma.supportConversation.upsert({
      where: {
        channel_participantId: { channel, participantId },
      },
      create: { channel, participantId },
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

    return jsonOk({ conversation: serializeConversation(conversation) });
  });
}
