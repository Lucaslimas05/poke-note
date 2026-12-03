-- Deck ativo: o deck selecionado pelo usuário, no máximo um por usuário.
ALTER TABLE "Deck" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: o deck não arquivado e não excluído mais recente de cada usuário vira o ativo.
UPDATE "Deck" SET "isActive" = true
WHERE "id" IN (
  SELECT DISTINCT ON ("userId") "id"
  FROM "Deck"
  WHERE "deletedAt" IS NULL AND "archivedAt" IS NULL
  ORDER BY "userId", "createdAt" DESC, "id" DESC
);

-- CreateIndex
CREATE UNIQUE INDEX "Deck_userId_active_key" ON "Deck"("userId") WHERE ("isActive" = true);
