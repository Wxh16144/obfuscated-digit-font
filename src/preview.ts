import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';
import { CONSTANTS } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function startPreviewServer(
  fontOutputPath: string,
  port = CONSTANTS.DEFAULT_PREVIEW_PORT,
  numbermap: Record<string, string> = {} // Pass the current parsed map
) {
  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
      const htmlPath = path.resolve(__dirname, '../web/index.html');
      fs.readFile(htmlPath, 'utf8', (err, data) => {
        if (err) {
          res.writeHead(500);
          return res.end('Error loading index.html');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(data);
      });
    } 
    // Expose numbermap json config to the frontend
    else if (req.url === '/api/numbermap') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(numbermap));
    } 
    else if (req.url?.match(/\.(ttf|otf|woff|woff2|eot)$/i)) {
      fs.readFile(path.resolve(process.cwd(), fontOutputPath), (err, data) => {
        if (err) {
          res.writeHead(404);
          return res.end('Font not found. Did you generate it successfully?');
        }
        res.writeHead(200, {
          'Content-Type': 'font/ttf',
          'Access-Control-Allow-Origin': '*' 
        });
        res.end(data);
      });
    } else {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(port, () => {
    console.log(`\n  ${chalk.green('➜')}  ${chalk.bold('Preview')}:   ${chalk.cyan(`http://localhost:${port}/`)}`);
    console.log(`  ${chalk.green('➜')}  ${chalk.bold('Font Path')}: ${chalk.gray(fontOutputPath)}\n`);
  });
}