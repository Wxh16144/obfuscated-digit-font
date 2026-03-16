import fse from 'fs-extra';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { encodeDigits } from 'digit-font';
import { withObfuscationConfig, OBFUSCATION_META, generateObfuscatedFontCss } from './genCSS.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const htmlPath = path.join(__dirname, 'index.html');
const outputPath = path.join(__dirname, './tmp/index.html');

function obfuscateHtml() {
  let htmlContent = fse.readFileSync(htmlPath, 'utf-8');

  withObfuscationConfig((config) => {
    htmlContent = htmlContent.replace(/(<body[^>]*>)([\s\S]*?)(<\/body>)/i, (match, bodyStart, bodyContent, bodyEnd) => {
      const obfuscatedBodyContent = bodyContent.replace(/>([^<]+)</g, (textMatch: string, textContent: string) => {
        const obfuscatedText = textContent.replace(/\d+/g, (digits: string) => {
          return encodeDigits(digits, config.numberMap);
        });
        return `>${obfuscatedText}<`;
      });
      return `${bodyStart}${obfuscatedBodyContent}${bodyEnd}`;
    });

    const className = OBFUSCATION_META.className;
    if (/<body\b[^>]*class=/i.test(htmlContent)) {
      htmlContent = htmlContent.replace(/(<body\b[^>]*class=")([^"]*)(")/i, `$1$2 ${className}$3`);
    } else {
      htmlContent = htmlContent.replace(/<body/i, `<body class="${className}"`);
    }

    // 将生成的完整 CSS（含字体 Base64 数据）通过 <style> 内联插入页面
    const inlineCss = generateObfuscatedFontCss();
    const styleTag = `\n    <style>\n${inlineCss}\n    </style>\n`;
    htmlContent = htmlContent.replace(/<\/head>/i, `${styleTag}</head>`);

    // 写回混淆后的结果文件
    fse.writeFileSync(outputPath, htmlContent, 'utf-8');
    console.log(`✅ HTML 已成功混淆！输出路径: ${outputPath}`);
  });
}

// 执行混淆
obfuscateHtml();
