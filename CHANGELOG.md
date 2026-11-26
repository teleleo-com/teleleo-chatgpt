# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/). The text after each version is what ChatGPT users see as release notes (`publication.release_notes` in `plugin.json`), followed by the details.

## [Unreleased]

### Added

- `teleleo_get_call_transcript` in the tool table and the validator. The Teleleo MCP server now returns what was said in a call when call transcription is on for the account.

## [1.1.0] - 2026-11-23

Every SMS, reply and scheduled SMS is now shown as a preview and sent only after you confirm it in a separate message. ChatGPT explains Teleleo's sending rules, such as one recipient per SMS, and points to the dashboard for bulk SMS.

### Changed

- The package uses the Agent Plugins 1.0.0 layout: `plugin.json` and `mcp.json` at the root, with the OpenAI settings in `extensions.com.openai`. It replaces `.codex-plugin/plugin.json` and `.mcp.json`.
- The `messaging` skill is rewritten: one confirmation flow for every outgoing SMS, clearer rules for choosing the SIM, and explanations of the limits the Teleleo server enforces.
- Requests to text several contacts resolve the selection first: one number gets the usual preview, several numbers are pointed to SMS campaigns in the Teleleo dashboard.
- The `get-started` skill describes signing in to ChatGPT instead of Codex menus and reports subscription and modem status.
- The review test cases state the setup, the expected behavior and how to check it.

### Removed

- The per-tool `approval_mode` in the MCP configuration. It is a Codex user setting, not part of a plugin's MCP configuration; ChatGPT asks for approval of write tools on its own.

### Added

- Availability in every country where ChatGPT offers plugins (`publication.countries` is empty).
- Validation against the Agent Plugins schemas and the OpenAI submission rules, a reproducible build of the upload ZIP, and GitHub workflows for checks and releases.

## [1.0.3] - 2026-11-23

Preview and confirm each outgoing SMS or reply in a separate turn. Requests to text all contacts can resolve to one number. Edits require a fresh preview.

## [1.0.2] - 2026-11-23

Get started now checks device status. New starter prompts cover recent texts, missed calls, and drafting a reply. Replies use the receiving SIM, and new texts can use the only eligible online device.

[Unreleased]: https://github.com/teleleo-com/teleleo-chatgpt/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/teleleo-com/teleleo-chatgpt/releases/tag/v1.1.0
