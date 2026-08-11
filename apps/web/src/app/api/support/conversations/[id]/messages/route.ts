import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, jsonOk, withAuth } from "@/lib/api";
import { canAccessConversation, markConversationRead } from "@/lib/support";
import { publishRealtime } from "@/lib/realtime";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "DRIVER", "PHARMACY_STAFF", "PHARMACY_ADMIN"],
    async (user) => {
      const { id } = await ctx.params;
      const conversation = await canAccessConversation(user, id);
      if (!conversation) return jsonError("Conversation not found", 404);
      await markConversationRead(user, id);

      const since = req.nextUrl.searchParams.get("since");
      const messages = await prisma.supportMessage.findMany({
        where: {
          conversationId: id,
          ...(since
            ? { createdAt: { gt: new Date(since) } }
            : {}),
        },
        orderBy: { createdAt: "asc" },
        include: {
          sender: {
            select: { id: true, firstName: true, lastName: true, role: true },
          },
        },
        take: 200,
      });

      return jsonOk({
        conversationId: id,
        messages: messages.map((m) => ({
          id: m.id,
          body: m.body,
          createdAt: m.createdAt,
          senderId: m.senderId,
          sender: m.sender,
        })),
      });
    }
  );
}

export async function POST(req: NextRequest, ctx: Ctx) {
  return withAuth(
    req,
    ["SUPER_ADMIN", "DRIVER", "PHARMACY_STAFF", "PHARMACY_ADMIN"],
    async (user) => {
      const { id } = await ctx.params;
      const conversation = await canAccessConversation(user, id);
      if (!conversation) return jsonError("Conversation not found", 404);

      const body = await req.json();
      const text = String(body.body || "").trim();
      if (!text) return jsonError("Message body is required");
      if (text.length > 2000) return jsonError("Message is too long");

      const message = await prisma.$transaction(async (tx) => {
        const created = await tx.supportMessage.create({
          data: {
            conversationId: id,
            senderId: user.id,
            body: text,
          },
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
        });
        await tx.supportConversation.update({
          where: { id },
          data: { updatedAt: new Date() },
        });
        return created;
      });

      publishRealtime(
        "support",
        conversation.participant.pharmacyId ?? user.pharmacyId
      );

      return jsonOk(
        {
          message: {
            id: message.id,
            body: message.body,
            createdAt: message.createdAt,
            senderId: message.senderId,
            sender: message.sender,
          },
        },
        { status: 201 }
      );
    }
  );
}
