// Prints the D1 schema as one SQL script (used to create the tables through the Cloudflare API).
import { SCHEMA } from '../src/server/handler.ts';
process.stdout.write(SCHEMA.map((s) => s.replace(/\s+/g, ' ') + ';').join('\n'));
