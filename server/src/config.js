import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { hashCodeWithSalt } from './utils/security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Server-only salt and precomputed SHA-256 digest of the GODARKO classroom vault code.
// Plaintext code is never exposed to the client or API responses.
const DEFAULT_SALT = 'arko_classroom_vault_v2::9xK4mP2q::';
const DEFAULT_GODARKO_HASH = '4b28ac5a412a5dd74a712fe421e5b8bf4d9347d47395df90bda680d65b6a7fd0';
const DEFAULT_SHREYAN_HASH = 'f823f86b4322d0dfb3c012e97335c37d6a5ecc0fb0722c05ca728198b6cc5e96';
const DEFAULT_INF_COINS_HASH = '019aadde8396d1e229db55015002e42e55050ab2da5f6d35a393002d02ea9d8f';
const DEFAULT_MAX_RANK_HASH = '059df5f24cffbc6cf250362dbcb6a0d847cd67e76cb74a4469507549770c1672';
const DEFAULT_ADMIN_REVIEW_HASH = 'e2c06aa39d62e2b4fb32932a816216003fa426082d0905cff8f2eae6223154f9';
const DEFAULT_ADMIN_SHREYAN_HASH = '0281d3d20cbdcc14ef6d2ca6bcc2b4b86cb090e881a284f113866377e4778249';

export const config = {
  port: Number(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || '*',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '',
  localDbPath: process.env.LOCAL_DB_PATH
    ? path.resolve(__dirname, '../../', process.env.LOCAL_DB_PATH)
    : path.resolve(__dirname, '../data/arko_db.json'),
  godarkoSalt: DEFAULT_SALT,
  adminReviewCodeHash: process.env.ADMIN_REVIEW_PASSWORD ? hashCodeWithSalt(process.env.ADMIN_REVIEW_PASSWORD, DEFAULT_SALT) : DEFAULT_ADMIN_REVIEW_HASH,
  adminShreyanCodeHash: process.env.ADMIN_SHREYAN_PASSWORD ? hashCodeWithSalt(process.env.ADMIN_SHREYAN_PASSWORD, DEFAULT_SALT) : DEFAULT_ADMIN_SHREYAN_HASH,
  maxRankCodeHash: process.env.MAX_RANK_CODE ? hashCodeWithSalt(process.env.MAX_RANK_CODE, DEFAULT_SALT) : DEFAULT_MAX_RANK_HASH,
  infiniteCoinsCodeHash: process.env.INFINITE_COINS_CODE ? hashCodeWithSalt(process.env.INFINITE_COINS_CODE, DEFAULT_SALT) : DEFAULT_INF_COINS_HASH,
  shreyanCodeHash: process.env.SHREYAN_UNLOCK_CODE ? hashCodeWithSalt(process.env.SHREYAN_UNLOCK_CODE, DEFAULT_SALT) : DEFAULT_SHREYAN_HASH,
  godarkoCodeHash: process.env.GODARKO_UNLOCK_CODE
    ? hashCodeWithSalt(process.env.GODARKO_UNLOCK_CODE, DEFAULT_SALT)
    : DEFAULT_GODARKO_HASH,
};
