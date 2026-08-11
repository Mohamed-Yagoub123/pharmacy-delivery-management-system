-- AlterTable
ALTER TABLE "SupportConversation" ADD COLUMN     "adminLastReadAt" TIMESTAMP(3),
ADD COLUMN     "participantLastReadAt" TIMESTAMP(3);
