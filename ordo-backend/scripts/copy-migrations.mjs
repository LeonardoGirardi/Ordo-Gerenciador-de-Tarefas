// Migrations are plain .sql files, which tsc does not emit. Copy them next to
// the compiled runner so `npm run migrate:prod` works inside the image.
import { cp, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'src', 'db', 'migrations');
const to = join(root, 'dist', 'db', 'migrations');

await mkdir(dirname(to), { recursive: true });
await cp(from, to, { recursive: true });
console.log(`Copied migrations -> ${to}`);
