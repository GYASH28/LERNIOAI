CREATE TABLE "TutorPreference" (
  "userId" TEXT NOT NULL,
  "language" TEXT NOT NULL DEFAULT 'default',
  "depth" TEXT NOT NULL DEFAULT 'default',
  "example" TEXT NOT NULL DEFAULT 'default',
  "useProgress" BOOLEAN NOT NULL DEFAULT false,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TutorPreference_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "TutorPreference_language_check" CHECK ("language" IN ('default', 'english', 'hinglish', 'marathi')),
  CONSTRAINT "TutorPreference_depth_check" CHECK ("depth" IN ('default', 'short', 'worked')),
  CONSTRAINT "TutorPreference_example_check" CHECK ("example" IN ('default', 'engineering', 'everyday'))
);

ALTER TABLE "TutorPreference" ADD CONSTRAINT "TutorPreference_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
