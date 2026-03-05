import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import ini from 'ini';
import fg from 'fast-glob';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const CONSTANTS = {
  BUILTIN_FONTS_DIR: path.join(__dirname, '../fonts'),
  DEFAULT_CONFIG_FILE_NAME: '.obf-digit.cfg',
  DEFAULT_OUTPUT_FONT: 'obfuscated-digits.ttf',
  DEFAULT_INPUT_FONT: path.join(__dirname, '../fonts/Roboto-Regular.ttf'),
  DEFAULT_PREVIEW_PORT: 12337,
};

export interface NumberMap {
  decode: Record<string, string>;
  encode: Record<string, string>;
}

export interface ObfConfig {
  input: string;
  output: string;
  preview: {
    enable: boolean;
    port: number;
  };
  numberMap: NumberMap;
}

export function getBuiltinFonts(): string[] {
  return fg.sync('*.{ttf,otf,woff,woff2}', {
    cwd: CONSTANTS.BUILTIN_FONTS_DIR,
    deep: 1,
    onlyFiles: true,
  });
}

export function resolveFontPath(input: string): string {
  const builtinFonts = getBuiltinFonts();
  if (builtinFonts.includes(input)) {
    return path.join(CONSTANTS.BUILTIN_FONTS_DIR, input);
  }
  return path.resolve(process.cwd(), input);
}

/**
 * Load and merge config from file with defaults
 */
export function loadConfig(configPath?: string): ObfConfig {

  // Resolve the config file path in the following priority:
  // 1. Explicitly provided path via CLI
  // 2. Current working directory (cwd)
  // 3. User's home directory (HOME)
  // 4. XDG config home directory (XDG_CONFIG_HOME)
  const searchDirs = [
    process.cwd(),
    process.env.HOME,
    process.env.XDG_CONFIG_HOME,
  ].filter(Boolean) as string[];

  const realConfigPath = configPath ?? searchDirs
    .map((dir) => path.join(dir, CONSTANTS.DEFAULT_CONFIG_FILE_NAME))
    .find((p) => fs.existsSync(p));

  // Default values
  let rawInput = CONSTANTS.DEFAULT_INPUT_FONT;
  let rawOutput = CONSTANTS.DEFAULT_OUTPUT_FONT;
  let previewEnable = false;
  let previewPort = CONSTANTS.DEFAULT_PREVIEW_PORT;
  let decodeMap: Record<string, string> = {
    '0': '9', '1': '3', '2': '6', '3': '8', '4': '7',
    '5': '2', '6': '5', '7': '4', '8': '1', '9': '0',
  };

  if (realConfigPath && fs.existsSync(realConfigPath)) {
    try {
      const fileContent = fs.readFileSync(realConfigPath, 'utf-8');
      const parsed = ini.parse(fileContent);

      if (parsed.general?.input) rawInput = parsed.general.input;
      if (parsed.general?.output) rawOutput = parsed.general.output;

      if (parsed.preview) {
        previewEnable = parsed.preview.enable === true || parsed.preview.enable === 'true';
        if (parsed.preview.port) {
          previewPort = parseInt(String(parsed.preview.port), 10);
        }
      }

      if (parsed.numbermap && Object.keys(parsed.numbermap).length > 0) {
        decodeMap = { ...parsed.numbermap };
      }
    } catch (err: any) {
      console.error(`Warning: Failed to parse config file ${configPath} - ${err.message}`);
    }
  }

  // Calculate inverse map for encoding
  const encodeMap = Object.fromEntries(
    Object.entries(decodeMap).map(([k, v]) => [v, k])
  );

  return {
    input: resolveFontPath(rawInput.trim()),
    output: path.resolve(process.cwd(), rawOutput.trim()),
    preview: {
      enable: previewEnable,
      port: previewPort,
    },
    numberMap: {
      decode: decodeMap,
      encode: encodeMap,
    },
  };
}
