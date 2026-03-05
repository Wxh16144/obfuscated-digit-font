import * as fs from 'fs';
import * as path from 'path';
import mri from 'mri';
import chalk from 'chalk';
import { fileURLToPath } from 'url';
import { encodeDigits, decodeDigits, generateObfuscatedFont } from './core.js';
import { loadConfig } from './config.js';
import { startPreviewServer } from './preview.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const resolvePath = (...arg: string[]) => path.resolve(__dirname, ...arg);

const pkgPath = resolvePath('../package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

const args = mri(process.argv.slice(2), {
  alias: {
    o: 'output',
    i: 'input',
    h: 'help',
    v: 'version',
    p: 'port',
    c: 'config' // Add support for custom config file
  },
  boolean: ['help', 'version', 'preview']
});

if (args.version) {
  console.log(`${chalk.bold.blue(pkg.name)} ${chalk.cyan(`v${pkg.version}`)}`);
  process.exit(0);
}

function printHelp() {
  console.log(`
${chalk.bold('Usage:')} obf-digit [options] [command]

${chalk.bold('Description:')}
  A CLI tool to generate obfuscated digit fonts and encode/decode digit strings.
  It maps standard digits (0-9) to custom glyphs based on your configuration.

${chalk.bold('Commands:')}
  gen, generate                  Generate the obfuscated font based on the config.
  preview                        Start a web server to preview existing generated font.
  encode <text>                  Encode a digit string using the configured number map.
  decode <text>                  Decode an obfuscated digit string back to normal.

${chalk.bold('Options:')}
  ${chalk.cyan('-c, --config')}    <file>   Path to config file (default: .obf-digit.cfg).
  ${chalk.cyan('-i, --input')}     <file>   Path to the input font file (e.g., .ttf, .otf).
  ${chalk.cyan('-o, --output')}    <file>   Path to the output obfuscated font file.
  ${chalk.cyan('--preview')}                Start the preview server automatically after generating. 
  ${chalk.cyan('-p, --port')}      <number> Port for the preview server.
  ${chalk.cyan('-h, --help')}               Show this help message.
  ${chalk.cyan('-v, --version')}            Show version number.
`);
}

if (args.help) {
  printHelp();
  process.exit(0);
}

// Load configurations centrally
const config = loadConfig(args.config);

// CLI arguments have higher priority than the config file
const inputFontPath = args.input ? path.resolve(process.cwd(), args.input) : config.input;
const outputFontPath = args.output ? path.resolve(process.cwd(), args.output) : config.output;
const isPreviewEnabled = args.preview || config.preview.enable;
const previewPort = args.port ? Number(args.port) : config.preview.port;

const [command, ...inputParts] = args._;

if (!command) {
  console.error(chalk.red(`✖ Error: No command provided.`));
  console.log(chalk.dim(`Run '--help' for usage information.`));
  process.exit(1);
}

if (command === 'encode' || command === 'decode') {
  const inputText = inputParts.join(' ');
  if (!inputText) {
    console.error(chalk.red(`✖ Error: Please input text to ${command}`));
    process.exit(1);
  }
  try {
    const result = command === 'encode' 
      ? encodeDigits(inputText, config.numberMap) 
      : decodeDigits(inputText, config.numberMap);
    console.log(result);
  } catch (err: any) {
    console.error(chalk.red(`✖ Error: ${err.message}`));
  }
  process.exit(0);
}

if (command === 'gen' || command === 'generate') {
  console.log(chalk.blue(`ℹ Starting font generation...`));
  try {
    generateObfuscatedFont(inputFontPath, outputFontPath, config.numberMap);
    console.log(chalk.green(`✔ Success! Font generated at: `) + chalk.underline(outputFontPath));

    if (isPreviewEnabled) {
      // Pass the decoded map to the preview server to expose it via API
      startPreviewServer(outputFontPath, previewPort, config.numberMap.decode);
    } else {
      process.exit(0);
    }
  } catch (err: any) {
    console.error(chalk.red(`✖ Failed to generate font: ${err.message}`));
    process.exit(1);
  }

} else if (command === 'preview') {
  if (!fs.existsSync(outputFontPath)) {
    console.error(chalk.red(`✖ Error: Font file not found at ${outputFontPath}`));
    console.log(chalk.dim(`Have you generated it yet? Try running 'obf-digit gen' first.`));
    process.exit(1);
  }

  startPreviewServer(outputFontPath, previewPort, config.numberMap.decode);

} else {
  console.error(chalk.red(`✖ Error: Unknown command '${command}'`));
  console.log(chalk.dim(`Run '--help' to see available commands.`));
  process.exit(1);
}