import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

/** Finds docs/api-spec.yaml by walking up from this file (works for src/ and dist/). */
function findSpecPath(): string {
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i++) {
    const candidate = path.join(dir, 'docs', 'api-spec.yaml');
    if (existsSync(candidate)) return candidate;
    dir = path.dirname(dir);
  }
  throw new Error('docs/api-spec.yaml not found');
}

export function loadOpenApiDocument(): Record<string, unknown> {
  return YAML.parse(readFileSync(findSpecPath(), 'utf8')) as Record<string, unknown>;
}
