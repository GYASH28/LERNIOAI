CREATE TABLE "TutorMemoryState" (
    "userId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "epoch" INTEGER NOT NULL DEFAULT 0,
    "entries" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TutorMemoryState_pkey" PRIMARY KEY ("userId"),
    CONSTRAINT "TutorMemoryState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TutorMemoryState_entries_check" CHECK (
      CASE WHEN jsonb_typeof("entries") = 'array' THEN jsonb_array_length("entries") <= 32 ELSE false END
    )
);
