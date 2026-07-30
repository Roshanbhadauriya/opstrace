import { seedDatabase } from '../src/db/seed';
import { logger } from '../src/lib/logger';

seedDatabase()
  .then(() => {
    logger.info('Seed process finished successfully.');
    process.exit(0);
  })
  .catch((err) => {
    logger.error('Seed process failed:', err);
    process.exit(1);
  });
