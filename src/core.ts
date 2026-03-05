import * as opentype from 'opentype.js';
import * as fs from 'fs';
import { NumberMap } from './config.js';

export function encodeDigits(input: string | number, map: NumberMap): string {
  if (typeof input !== 'string') input = String(input);
  return input.replace(/\d/g, (digit) => map.encode[digit] || digit);
}

export function decodeDigits(input: string | number, map: NumberMap): string {
  if (typeof input !== 'string') input = String(input);
  return input.replace(/\d/g, (digit) => map.decode[digit] || digit);
}

function getDigitMapping(map: NumberMap) {
  const mapping: Record<number, number> = {};
  for (const [src, target] of Object.entries(map.decode)) {
    const sourceCodePoint = src.codePointAt(0)!;
    const targetCodePoint = target.codePointAt(0)!;
    mapping[sourceCodePoint] = targetCodePoint;
  }
  return mapping;
}

export function generateObfuscatedFont(inputPath: string, outputPath: string, map: NumberMap): void {
  const mapping = getDigitMapping(map);

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Template font not found at: ${inputPath}`);
  }

  let templateFont: opentype.Font;
  try {
    templateFont = opentype.loadSync(inputPath);
    console.log(`Loaded template font from: ${inputPath}`);
  } catch (err: any) {
    throw new Error(`Invalid font format or unable to read file: ${err.message}`);
  }

  const glyphs = [
    new opentype.Glyph({
      name: '.notdef',
      advanceWidth: 250,
      path: new opentype.Path(),
    }),
  ];

  for (const [sourceCodePoint, targetCodePoint] of Object.entries(mapping)) {
    const srcCp = parseInt(sourceCodePoint);
    const sourceGlyph = templateFont.charToGlyph(String.fromCodePoint(targetCodePoint));
    if (!sourceGlyph) {
      console.warn(`Skip U+${sourceCodePoint}: No glyph found for U+${targetCodePoint}`);
      continue;
    }

    glyphs.push(
      new opentype.Glyph({
        name: `uni${srcCp.toString(16).toUpperCase()}`,
        unicode: srcCp,
        advanceWidth: sourceGlyph.advanceWidth,
        path: sourceGlyph.path as any,
      })
    );
  }

  const newFont = new opentype.Font({
    familyName: 'MinObfDigits',
    styleName: 'Regular',
    unitsPerEm: templateFont.unitsPerEm || 512,
    ascender: templateFont.ascender || 410,
    descender: templateFont.descender || -102,
    glyphs: glyphs,
  });

  fs.writeFileSync(outputPath, Buffer.from(newFont.toArrayBuffer()));
}