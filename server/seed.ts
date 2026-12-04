import 'dotenv/config';
import { seedDatabase } from './store.ts';

const { dbPath, db } = seedDatabase();

console.log(
  `FreshFram database seeded at ${dbPath} (${db.users.length} users, ${db.farmers.length} farmers, ${db.listings.length} listings, ${db.requests.length} requests, ${db.supportCases.length} support cases).`
);
