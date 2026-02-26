import * as vscode from 'vscode';
import { exec } from 'child_process';
import * as path from 'path';
import * as os from 'os';

const DEFAULT_PATTERN = '\\b(error|failed|exception|traceback|fatal)\\b';

function platformKey(): 'macos' | 'linux' | 'windows' {
  if (process.platform === 'darwin') {
    return 'macos';
  }

  if (process.platform === 'win32') {
    return 'windows';
  }

  return 'linux';
}

function getSoundCommand(config: vscode.WorkspaceConfiguration): string {
  return config.get<string>(`soundCommand.${platformKey()}`, '');
}

function resolveSoundFilePath(extensionPath: string, configuredPath: string): string {
  const trimmed = configuredPath.trim();
  if (!trimmed) {
    return '';
  }

  if (trimmed.startsWith('~/')) {
    return path.join(os.homedir(), trimmed.slice(2));
  }

  if (path.isAbsolute(trimmed)) {
    return trimmed;
  }

  return path.join(extensionPath, trimmed);
}

function buildCommandFromSoundFile(soundFilePath: string): string {
  const key = platformKey();

  if (key === 'macos') {
    return `afplay "${soundFilePath}"`;
  }

  if (key === 'windows') {
    const escaped = soundFilePath.replace(/'/g, "''");
    return `powershell -NoProfile -Command "(New-Object Media.SoundPlayer '${escaped}').PlaySync();"`;
  }

  return `paplay "${soundFilePath}"`;
}

function buildPlayCommand(config: vscode.WorkspaceConfiguration, extensionPath: string): string {
  const configuredSoundFile = config.get<string>('soundFile', '');
  const resolvedSoundFile = resolveSoundFilePath(extensionPath, configuredSoundFile);
  const configuredCommand = getSoundCommand(config);

  if (!resolvedSoundFile) {
    return configuredCommand;
  }

  if (configuredCommand.includes('{soundFile}')) {
    return configuredCommand.split('{soundFile}').join(resolvedSoundFile);
  }

  return buildCommandFromSoundFile(resolvedSoundFile);
}

function playSound(command: string): void {
  if (!command.trim()) {
    process.stdout.write('\x07');
    return;
  }

  exec(command, (err) => {
    if (err) {
      process.stdout.write('\x07');
    }
  });
}

function shouldPlayForExitCode(code: number | undefined): boolean {
  return typeof code === 'number' && code !== 0;
}

function parsePattern(patternText: string): RegExp | undefined {
  try {
    return new RegExp(patternText, 'i');
  } catch {
    return undefined;
  }
}

export function activate(context: vscode.ExtensionContext): void {
  let lastPlayedAt = 0;
  const extensionPath = context.extensionPath;
  const seenLinesByTerminal = new Map<vscode.Terminal, Set<string>>();
  const maxSeenLines = 300;

  const playIfNeeded = (): void => {
    const config = vscode.workspace.getConfiguration('terminalErrorSound');
    if (!config.get<boolean>('enabled', true)) {
      return;
    }

    const cooldownMs = Math.max(0, config.get<number>('cooldownMs', 1500));
    const now = Date.now();
    if (now - lastPlayedAt < cooldownMs) {
      return;
    }

    playSound(buildPlayCommand(config, extensionPath));
    lastPlayedAt = now;
  };

  const playIfMatchesText = (terminal: vscode.Terminal, line: string): void => {
    const config = vscode.workspace.getConfiguration('terminalErrorSound');
    if (!config.get<boolean>('enabled', true)) {
      return;
    }

    if (!config.get<boolean>('matchTerminalText', true)) {
      return;
    }

    const regex = parsePattern(config.get<string>('pattern', DEFAULT_PATTERN));
    if (!regex) {
      return;
    }

    const normalized = line.trim();
    if (!normalized || !regex.test(normalized)) {
      return;
    }

    const seen = seenLinesByTerminal.get(terminal) ?? new Set<string>();
    if (seen.has(normalized)) {
      return;
    }

    seen.add(normalized);
    if (seen.size > maxSeenLines) {
      const first = seen.values().next().value as string | undefined;
      if (first) {
        seen.delete(first);
      }
    }
    seenLinesByTerminal.set(terminal, seen);
    playIfNeeded();
  };

  const closeDisposable = vscode.window.onDidCloseTerminal((terminal) => {
    seenLinesByTerminal.delete(terminal);
    if (shouldPlayForExitCode(terminal.exitStatus?.code)) {
      playIfNeeded();
    }
  });

  const shellExecutionApi = vscode.window as typeof vscode.window & {
    onDidEndTerminalShellExecution?: (listener: (event: { exitCode?: number }) => unknown) => vscode.Disposable;
  };

  if (shellExecutionApi.onDidEndTerminalShellExecution) {
    const shellDisposable = shellExecutionApi.onDidEndTerminalShellExecution((event) => {
      if (shouldPlayForExitCode(event.exitCode)) {
        playIfNeeded();
      }
    });
    context.subscriptions.push(shellDisposable);
  }

  const linkProviderDisposable = vscode.window.registerTerminalLinkProvider({
    provideTerminalLinks(linkContext): vscode.ProviderResult<vscode.TerminalLink[]> {
      playIfMatchesText(linkContext.terminal, linkContext.line);
      return [];
    },
    handleTerminalLink(): void {
      // no-op
    }
  });

  const testSoundDisposable = vscode.commands.registerCommand('terminalErrorSound.testSound', () => {
    playIfNeeded();
    void vscode.window.showInformationMessage('Terminal Error Sound: test sound triggered.');
  });

  context.subscriptions.push(closeDisposable, linkProviderDisposable, testSoundDisposable);
}

export function deactivate(): void {
  // no-op
}
