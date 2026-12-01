/**
 * Seed do catálogo de arquétipos. Idempotente: upsert por slug, pode rodar quantas vezes quiser.
 * Uso: pnpm db:seed (dentro de apps/api).
 *
 * Registros de TESTE: os externalId são inventados. Trocar pela lista oficial do Limitless.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { OTHER_ARCHETYPE_SLUG } from '@pokenote/contracts';

import { env } from '../src/env.js';
import { PrismaClient } from '../src/generated/prisma/client.js';

type ArchetypeSeed = {
  slug: string;
  name: string;
  aliases: string[];
  iconNames: string[];
  externalSource?: string;
  externalId?: string;
  sortOrder: number;
};

const archetypes: ArchetypeSeed[] = [
  {
    slug: 'dragapult-ex',
    name: 'Dragapult ex',
    aliases: ['dragapult', 'pult'],
    iconNames: ['dragapult'],
    externalSource: 'LIMITLESS',
    externalId: 'test-dragapult-ex',
    sortOrder: 10,
  },
  {
    slug: 'alakazam',
    name: 'Alakazam',
    aliases: ['alakazam', 'zam'],
    iconNames: ['alakazam'],
    externalSource: 'LIMITLESS',
    externalId: 'test-alakazam',
    sortOrder: 20,
  },
  {
    // Arquétipo livre: o nome digitado vai em Match.opponentCustomName. Sempre por último.
    slug: OTHER_ARCHETYPE_SLUG,
    name: 'Outro',
    aliases: ['outro', 'other'],
    iconNames: [],
    sortOrder: 999,
  },
];

async function main() {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  });

  try {
    for (const { slug, ...data } of archetypes) {
      // Arquétipo nunca é apagado; o seed reativa um que estiver na lista.
      await prisma.archetype.upsert({
        where: { slug },
        create: { slug, ...data },
        update: { ...data, active: true },
      });
    }
    console.log(`✔ ${archetypes.length} arquétipos no catálogo`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('❌ Falha no seed:', err);
  process.exit(1);
});
