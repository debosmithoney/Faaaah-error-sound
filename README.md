# Faaaah Error Sound

<img src="media/icon.png" width="88" alt="Extension icon" align="right"/>

A VS Code extension that makes failed terminal commands audible, so you can notice errors while looking elsewhere in your editor.

**TypeScript · VS Code Extension API · MIT**

## Features

- Detect non-zero command exit codes through shell integration, with a terminal-close fallback.
- Match configurable error patterns in terminal text.
- Deduplicate recently seen lines and apply a cooldown between alerts.
- Configure sound playback for macOS, Linux or Windows, or use a custom sound file.
- Fall back to a terminal bell if the playback command fails.

## Try it locally

Requires VS Code 1.85+ and Node.js/npm.

```bash
npm ci
npm run compile
```

Open the repository in VS Code and press `F5` to launch an Extension Development Host. Open the Command Palette and run **Faaaah Error Sound: Test Sound**.

## Configuration

| Setting (prefix: `terminalErrorSound.`) | Default / behaviour |
| --- | --- |
| `enabled` | `true` — enables alerts |
| `matchTerminalText` | `true` — matches terminal text |
| `pattern` | Case-insensitive error-pattern regex |
| `cooldownMs` | `1500` — minimum interval between alerts |
| `soundFile` | Optional absolute, home-relative or extension-relative path |
| `soundCommand.macos` | macOS playback command |
| `soundCommand.linux` | Linux playback command |
| `soundCommand.windows` | Windows playback command |

Example VS Code user settings:

```json
{
  "terminalErrorSound.enabled": true,
  "terminalErrorSound.cooldownMs": 2000
}
```

To play your own sound, set `terminalErrorSound.soundFile` to a trusted local audio file. Custom playback commands support a `{soundFile}` placeholder.

**Security note:** Playback commands execute locally through the shell. Only use trusted sound paths and command settings; do not run this extension with untrusted workspace configurations. Platform audio tools and shell integration availability can affect detection/playback.

## Package and install

```bash
npm run package
```

This produces a `.vsix` package. In VS Code, open Extensions, choose **Install from VSIX…**, and select the generated package.

For maintainers publishing to the Marketplace, confirm the publisher ID in `package.json`, bump the version, then authenticate with the VS Code extension publishing tool:

```bash
npx vsce login <your-publisher-name>
npm run publish
```

See [CHANGELOG.md](CHANGELOG.md) for release notes and [LICENSE](LICENSE) for the MIT license.
