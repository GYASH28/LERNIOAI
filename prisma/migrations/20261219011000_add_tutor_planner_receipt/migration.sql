CREATE TABLE "TutorPlannerReceipt" (
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TutorPlannerReceipt_pkey" PRIMARY KEY ("messageId"),
    CONSTRAINT "TutorPlannerReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "TutorPlannerReceipt_userId_idx" ON "TutorPlannerReceipt"("userId");
