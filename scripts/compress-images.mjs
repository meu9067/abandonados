import { mkdir, readdir, stat } from 'node:fs/promises';
import { extname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOURCE_DIR = join(ROOT, 'src/images');
const OUTPUT_DIR = join(ROOT, 'public/images');

const MAX_WIDTH = 1600;
const WEBP_QUALITY = 75;

const SUPPORTED_EXT = new Set(['.jpg', '.jpeg', '.png']);

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });

  const entries = await readdir(SOURCE_DIR);
  const images = entries.filter((name) => SUPPORTED_EXT.has(extname(name).toLowerCase()));

  if (!images.length) {
    console.log(`No images found in ${SOURCE_DIR}`);
    return;
  }

  let totalBefore = 0;
  let totalAfter = 0;

  for (const file of images) {
    const inputPath = join(SOURCE_DIR, file);
    const outputName = `${basename(file, extname(file))}.webp`;
    const outputPath = join(OUTPUT_DIR, outputName);

    const { size: beforeSize } = await stat(inputPath);

    await sharp(inputPath)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toFile(outputPath);

    const { size: afterSize } = await stat(outputPath);
    totalBefore += beforeSize;
    totalAfter += afterSize;

    console.log(
      `${file} -> images/${outputName} (${(beforeSize / 1024).toFixed(0)}KB -> ${(afterSize / 1024).toFixed(0)}KB)`
    );
  }

  const savedPct = (100 * (1 - totalAfter / totalBefore)).toFixed(1);
  console.log(
    `\nDone. ${images.length} image(s) compressed, total ${(totalBefore / 1024).toFixed(0)}KB -> ${(totalAfter / 1024).toFixed(0)}KB (${savedPct}% smaller).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
