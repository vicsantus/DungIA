// Gera src/guia.ts a partir de guia/GUIA.md (cópia literal, nada resumido).
import { readFileSync, writeFileSync } from 'node:fs';

const texto = readFileSync(new URL('../guia/GUIA.md', import.meta.url), 'utf8');
writeFileSync(
  new URL('../src/guia.ts', import.meta.url),
  `// GERADO por "npm run guia" a partir de guia/GUIA.md. Não edite à mão.\nexport const GUIA = ${JSON.stringify(texto)};\n`,
);
