import { NextRequest } from "next/server";
import { jsonOk, withAuth } from "@/lib/api";
import { getOrCreateMine, serializeConversation } from "@/lib/support";

export async function GET(req: NextRequest) {
  return withAuth(
    req,
    ["DRIVER", "PHARMACY_STAFF", "PHARMACY_ADMIN"],
    async (user) => {
      const conversation = await getOrCreateMine(user);
      return jsonOk({ conversation: serializeConversation(conversation) });
    }
  );
}
