import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';

const FORBIDDEN_SINGLE_LETTERS = new Set([
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
  'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z'
]);

const FORBIDDEN_ABBREVIATIONS = new Set([
  'res', 'req', 'err', 'cb', 'acc', 'val'
]);

interface Finding {
  file: string;
  line: number;
  word: string;
  kind: string;
  snippet: string;
}

function checkIdentifier(name: string, node: ts.Node, sourceFile: ts.SourceFile, filePath: string, findings: Finding[], kind: string) {
  const isSingleLetter = FORBIDDEN_SINGLE_LETTERS.has(name);
  const isForbiddenAbbr = FORBIDDEN_ABBREVIATIONS.has(name);

  if (isSingleLetter || isForbiddenAbbr) {
    const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
    const lineNum = line + 1;
    const lineStart = sourceFile.getPositionOfLineAndCharacter(line, 0);
    const lineEnd = sourceFile.getLineEndOfPosition(node.getStart(sourceFile));
    const snippet = sourceFile.text.substring(lineStart, lineEnd).trim();

    findings.push({
      file: filePath,
      line: lineNum,
      word: name,
      kind,
      snippet
    });
  }
}

function inspectTsFile(filePath: string, findings: Finding[]) {
  const fileContent = readFileSync(filePath, 'utf-8');
  let scriptContent = fileContent;

  // If Svelte file, extract <script> blocks
  if (filePath.endsWith('.svelte')) {
    const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    let match;
    let accumulated = '';
    let lastIndex = 0;
    while ((match = scriptRegex.exec(fileContent)) !== null) {
      // replace non-script content with newlines to preserve line numbers
      const preceding = fileContent.substring(lastIndex, match.index);
      const newlines = preceding.replace(/[^\n]/g, ' ');
      accumulated += newlines + match[1];
      lastIndex = match.index + match[0].length;
    }
    scriptContent = accumulated + fileContent.substring(lastIndex).replace(/[^\n]/g, ' ');
  }

  const sourceFile = ts.createSourceFile(
    filePath,
    scriptContent,
    ts.ScriptTarget.Latest,
    true
  );

  function visit(node: ts.Node) {
    // 1. Variable declaration: const x = ...
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      checkIdentifier(node.name.text, node.name, sourceFile, filePath, findings, 'variable');
    }

    // 2. Function parameter: (e: MouseEvent) => ...
    if (ts.isParameter(node) && ts.isIdentifier(node.name)) {
      checkIdentifier(node.name.text, node.name, sourceFile, filePath, findings, 'parameter');
    }

    // 3. Catch clause: catch (err)
    if (ts.isCatchClause(node) && node.variableDeclaration && ts.isIdentifier(node.variableDeclaration.name)) {
      checkIdentifier(node.variableDeclaration.name.text, node.variableDeclaration.name, sourceFile, filePath, findings, 'catch');
    }

    // 4. For / For-in / For-of variable: for (let i = 0; ...) or for (const t of tasks)
    if (ts.isForStatement(node) || ts.isForOfStatement(node) || ts.isForInStatement(node)) {
      // Child nodes will be visited
    }

    // 5. Binding elements: const { u, p } = ...
    if (ts.isBindingElement(node) && ts.isIdentifier(node.name)) {
      checkIdentifier(node.name.text, node.name, sourceFile, filePath, findings, 'destructuring');
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
}

function walkDir(dir: string, fileList: string[]) {
  const files = readdirSync(dir);
  for (const file of files) {
    const fullPath = join(dir, file);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.svelte-kit' && file !== 'build' && file !== 'generated') {
        walkDir(fullPath, fileList);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.svelte')) {
      fileList.push(fullPath);
    }
  }
}

const files: string[] = [];
walkDir(join(process.cwd(), 'src'), files);

const findings: Finding[] = [];
for (const file of files) {
  inspectTsFile(file, findings);
}

const grouped: Record<string, Finding[]> = {};
for (const f of findings) {
  if (!grouped[f.file]) grouped[f.file] = [];
  grouped[f.file].push(f);
}

console.log(`\n======================================================`);
console.log(`AST Audit: Found ${findings.length} forbidden variables across ${Object.keys(grouped).length} files.`);
console.log(`======================================================`);

for (const [file, list] of Object.entries(grouped)) {
  console.log(`\n📄 ${file} (${list.length} issues):`);
  for (const item of list) {
    console.log(`   Line ${item.line} [${item.kind}: "${item.word}"]: ${item.snippet}`);
  }
}
