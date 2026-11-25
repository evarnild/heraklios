// npm run unity:dtos: regenerates the committed C# DTOs (§85, B8).
// `--print-hash` prints only the protocol hash (the bundle step reads it).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateDtos } from './unity-dtos-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DTO_FILE = path.join(root, 'unity/Heraklios/Assets/Heraklios/Host/Generated/HostDtos.g.cs');

const { cs, protocolHash } = generateDtos({ rootDir: root });
if (process.argv.includes('--print-hash')) {
  process.stdout.write(`${protocolHash}\n`);
} else {
  fs.mkdirSync(path.dirname(DTO_FILE), { recursive: true });
  fs.writeFileSync(DTO_FILE, cs);
  process.stdout.write(`unity-dtos: wrote ${path.relative(root, DTO_FILE)} (protocol ${protocolHash.slice(0, 12)})\n`);
}
