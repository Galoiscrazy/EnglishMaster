import { spawn } from 'child_process';

const CLI_TIMEOUT_MS = 180000; // 180 seconds - allow more time for complex generations

export function askClaude(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const cleanEnv = { ...process.env };
    // Remove Claude Code session env vars to avoid "nested session" detection
    // But KEEP CLAUDE_CODE_GIT_BASH_PATH (required on Windows)
    const keepVars = new Set(['CLAUDE_CODE_GIT_BASH_PATH']);
    for (const key of Object.keys(cleanEnv)) {
      if (key.toUpperCase().startsWith('CLAUDE') && !keepVars.has(key)) {
        delete cleanEnv[key];
      }
    }

    const child = spawn('claude', ['-p'], {
      shell: true,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: cleanEnv,
    });

    let stdout = '';
    let stderr = '';
    const timeout = setTimeout(() => {
      child.kill();
      reject(new Error('Claude CLI timed out after 180s'));
    }, CLI_TIMEOUT_MS);

    child.stdout.on('data', (data: Buffer) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data: Buffer) => {
      stderr += data.toString();
    });

    child.on('close', (code: number | null) => {
      clearTimeout(timeout);
      if (code === 0) {
        resolve(stdout.trim());
      } else {
        console.error('Claude CLI stderr:', stderr);
        reject(new Error(`Claude CLI failed (code ${code}): ${stderr || 'Unknown error'}`));
      }
    });

    child.on('error', (err: Error) => {
      clearTimeout(timeout);
      console.error('Claude CLI spawn error:', err.message);
      reject(new Error(`Failed to start Claude CLI: ${err.message}`));
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

const MAX_RETRIES = 2; // Total attempts = MAX_RETRIES + 1

export async function askClaudeJSON<T>(prompt: string): Promise<T> {
  const jsonPrompt = `${prompt}

CRITICAL JSON RULES:
1. Respond with ONLY valid JSON. No markdown, no backticks, no extra text.
2. First character must be { or [
3. NEVER use double quotes inside string values. Use single quotes instead. Bad: "She said \\"hello\\"" Good: "She said 'hello'"
4. Escape special characters properly in all strings.
5. Use single quotes for any quoted text within values. Example: "question": "Choose the correct form: 'She ___ to school every day'"`;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        console.log(`[askClaudeJSON] Retry attempt ${attempt}/${MAX_RETRIES}...`);
      }

      const response = await askClaude(jsonPrompt);
      return parseJSONResponse<T>(response);
    } catch (err) {
      lastError = err as Error;
      const errMsg = (err as Error).message;

      // Only retry on parse failures or timeouts, not on CLI spawn errors
      if (errMsg.includes('Failed to start Claude CLI')) {
        throw err;
      }

      if (attempt < MAX_RETRIES) {
        console.warn(`[askClaudeJSON] Attempt ${attempt + 1} failed: ${errMsg.substring(0, 100)}. Retrying...`);
        // Small delay before retry
        await new Promise(r => setTimeout(r, 1000));
      }
    }
  }

  throw lastError || new Error('askClaudeJSON failed after all retries');
}

// Extract and parse JSON from AI response text
function parseJSONResponse<T>(response: string): T {
  let jsonStr = response;
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  const firstBrace = jsonStr.indexOf('{');
  const firstBracket = jsonStr.indexOf('[');
  let startIdx = -1;
  let openChar = '{';
  let closeChar = '}';

  if (firstBrace === -1 && firstBracket === -1) {
    throw new Error(`No JSON found in AI response: ${jsonStr.substring(0, 200)}`);
  }

  if (firstBracket === -1 || (firstBrace !== -1 && firstBrace < firstBracket)) {
    startIdx = firstBrace;
  } else {
    startIdx = firstBracket;
    openChar = '[';
    closeChar = ']';
  }

  let depth = 0;
  let inString = false;
  let escape = false;
  let endIdx = -1;

  for (let i = startIdx; i < jsonStr.length; i++) {
    const ch = jsonStr[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\') { escape = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === openChar) depth++;
    if (ch === closeChar) {
      depth--;
      if (depth === 0) { endIdx = i; break; }
    }
  }

  jsonStr = endIdx === -1 ? jsonStr.substring(startIdx) : jsonStr.substring(startIdx, endIdx + 1);

  // Try parsing with progressive repair attempts
  const repairAttempts = [
    jsonStr,
    // Fix 1: trailing commas + control chars
    jsonStr.replace(/,\s*([}\]])/g, '$1').replace(/[\x00-\x1f]/g, ' '),
    // Fix 2: try to repair unescaped quotes inside strings
    repairUnescapedQuotes(jsonStr),
    // Fix 3: combined - repair quotes then fix trailing commas
    repairUnescapedQuotes(jsonStr).replace(/,\s*([}\]])/g, '$1').replace(/[\x00-\x1f]/g, ' '),
  ];

  for (const repairAttempt of repairAttempts) {
    try {
      return JSON.parse(repairAttempt) as T;
    } catch {
      continue;
    }
  }

  console.error('JSON parse failed after all repair attempts. Raw (800 chars):', response.substring(0, 800));
  throw new Error(`Failed to parse AI response as JSON: ${jsonStr.substring(0, 200)}`);
}

// Attempt to fix unescaped double quotes inside JSON string values
function repairUnescapedQuotes(json: string): string {
  // Strategy: walk through the JSON and escape any " that appears
  // inside a string value where it shouldn't be a structural quote
  const result: string[] = [];
  let i = 0;

  while (i < json.length) {
    const ch = json[i];

    // Not inside a string: copy as-is
    if (ch !== '"') {
      result.push(ch);
      i++;
      continue;
    }

    // Opening quote of a string
    result.push('"');
    i++;

    // Scan to find the real closing quote
    while (i < json.length) {
      const c = json[i];

      if (c === '\\') {
        // Escaped char, copy both
        result.push(c);
        i++;
        if (i < json.length) {
          result.push(json[i]);
          i++;
        }
        continue;
      }

      if (c === '"') {
        // Is this the real end of the string?
        // Look ahead: if followed by :, ,, }, ], or whitespace+any of those, it's structural
        const rest = json.substring(i + 1).trimStart();
        if (rest.length === 0 || /^[,:\]}\n\r]/.test(rest)) {
          // Real closing quote
          result.push('"');
          i++;
          break;
        } else {
          // Unescaped quote inside string - escape it
          result.push('\\"');
          i++;
          continue;
        }
      }

      result.push(c);
      i++;
    }
  }

  return result.join('');
}
