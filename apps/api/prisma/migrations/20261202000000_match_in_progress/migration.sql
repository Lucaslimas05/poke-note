-- Registro jogo a jogo: oponente opcional e resultado vazio enquanto a partida está em andamento.
ALTER TABLE "Match" ALTER COLUMN "opponentArchetypeId" DROP NOT NULL,
ALTER COLUMN "result" DROP NOT NULL;
