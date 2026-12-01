-- CreateEnum
CREATE TYPE "MatchContext" AS ENUM ('TRAINING', 'LOCAL_LEAGUE', 'LEAGUE_CHALLENGE', 'LEAGUE_CUP', 'REGIONAL', 'OTHER');

-- CreateEnum
CREATE TYPE "GameResult" AS ENUM ('WIN', 'LOSS', 'TIE');

-- CreateEnum
CREATE TYPE "WentFirst" AS ENUM ('ME', 'OPPONENT', 'UNKNOWN');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "displayName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "tokenVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Archetype" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aliases" TEXT[],
    "iconNames" TEXT[],
    "externalSource" TEXT,
    "externalId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 100,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Archetype_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Deck" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "archetypeId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "listText" TEXT,
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Deck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Match" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "deckId" UUID NOT NULL,
    "opponentArchetypeId" UUID NOT NULL,
    "opponentCustomName" TEXT,
    "context" "MatchContext" NOT NULL,
    "bestOf" INTEGER NOT NULL,
    "endedOnTime" BOOLEAN NOT NULL DEFAULT false,
    "result" "GameResult" NOT NULL,
    "notes" TEXT,
    "playedAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "deletedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Game" (
    "id" UUID NOT NULL,
    "matchId" UUID NOT NULL,
    "index" INTEGER NOT NULL,
    "result" "GameResult" NOT NULL,
    "wentFirst" "WentFirst" NOT NULL DEFAULT 'UNKNOWN',

    CONSTRAINT "Game_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_active_key" ON "User"("email") WHERE ("deletedAt" IS NULL);

-- CreateIndex
CREATE UNIQUE INDEX "Archetype_slug_key" ON "Archetype"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Archetype_externalSource_externalId_key" ON "Archetype"("externalSource", "externalId");

-- CreateIndex
CREATE INDEX "Deck_userId_deletedAt_archivedAt_idx" ON "Deck"("userId", "deletedAt", "archivedAt");

-- CreateIndex
CREATE INDEX "Deck_archetypeId_idx" ON "Deck"("archetypeId");

-- CreateIndex
CREATE INDEX "Match_userId_deletedAt_playedAt_idx" ON "Match"("userId", "deletedAt", "playedAt");

-- CreateIndex
CREATE INDEX "Match_userId_deckId_opponentArchetypeId_idx" ON "Match"("userId", "deckId", "opponentArchetypeId");

-- CreateIndex
CREATE INDEX "Match_userId_opponentArchetypeId_idx" ON "Match"("userId", "opponentArchetypeId");

-- CreateIndex
CREATE INDEX "Match_deckId_idx" ON "Match"("deckId");

-- CreateIndex
CREATE INDEX "Match_opponentArchetypeId_idx" ON "Match"("opponentArchetypeId");

-- CreateIndex
CREATE UNIQUE INDEX "Game_matchId_index_key" ON "Game"("matchId", "index");

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_archetypeId_fkey" FOREIGN KEY ("archetypeId") REFERENCES "Archetype"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Match" ADD CONSTRAINT "Match_opponentArchetypeId_fkey" FOREIGN KEY ("opponentArchetypeId") REFERENCES "Archetype"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Game" ADD CONSTRAINT "Game_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

