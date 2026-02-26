# Changelog

All notable changes to this project will be documented in this file.

## [0.2.0] - 2026-02-26
- Added stable terminal text-pattern detection for error-like lines.
- Added command palette action: `Faaaah Error Sound: Test Sound`.
- Added settings for text matching toggle and custom regex pattern.

## [0.1.1] - 2026-02-26
- Switched to stable VS Code APIs for publish compatibility.
- Trigger sound on non-zero terminal command exit codes.

## [0.1.0] - 2026-02-26
- Initial release.
- Detect terminal error-like output using configurable regex.
- Play platform-specific sound command with bell fallback.
- Add cooldown to avoid repeated alerts.
