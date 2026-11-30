# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/). The text after each version is what ChatGPT users see as release notes (`publication.release_notes` in `plugin.json`), followed by the details.

## [Unreleased]

### Changed

- Reading the SMS, calls and call transcripts of a modem needs active service on it, as sending already did: the Teleleo server refuses both for a modem without it from 2 December 2026. The README and the `get-started` and `messaging` skills say so; the modem is still listed.

## [1.1.0] - 2026-11-28

Ask what customers called about: ChatGPT now reads call transcripts, both sides of every answered call. Every text, reply and scheduled text is shown as a preview first and sent only after you confirm it in a separate message.

### Changed

- The listing leads with calls and call transcripts, in the words of [ai.teleleo.com](https://ai.teleleo.com/integrations/chatgpt): new subtitle, description, capabilities and starter prompts. It no longer mentions subscriptions or trials, which the plugin guidelines (1.3) do not allow.

- The package uses the Agent Plugins 1.0.0 layout: `plugin.json` and `mcp.json` at the root, with the OpenAI settings in `extensions.com.openai`. It replaces `.codex-plugin/plugin.json` and `.mcp.json`.
- The `messaging` skill is rewritten: one confirmation flow for every outgoing SMS, clearer rules for choosing the SIM, and explanations of the limits the Teleleo server enforces.
- Requests to text several contacts resolve the selection first: one number gets the usual preview, several numbers are pointed to SMS campaigns in the Teleleo dashboard.
- The `get-started` skill describes signing in to ChatGPT instead of Codex menus and reports subscription and modem status.
- The review test cases state the setup, the expected behavior and how to check it.

### Removed

- The per-tool `approval_mode` in the MCP configuration. It is a Codex user setting, not part of a plugin's MCP configuration; ChatGPT asks for approval of write tools on its own.

### Added

- Call transcripts: the `messaging` skill reads what was said on answered calls with `teleleo_get_call_transcript` and finds the texts that still need a reply.
- Availability in every country where ChatGPT offers plugins (`publication.countries` is empty).
- Validation against the Agent Plugins schemas and the OpenAI submission rules, including the wording of the listing, a reproducible build of the upload ZIP, and GitHub workflows for checks and releases.

## [1.0.3] - 2026-11-23

Preview and confirm each outgoing SMS or reply in a separate turn. Requests to text all contacts can resolve to one number. Edits require a fresh preview.

## [1.0.2] - 2026-11-23

Get started now checks device status. New starter prompts cover recent texts, missed calls, and drafting a reply. Replies use the receiving SIM, and new texts can use the only eligible online device.

[Unreleased]: https://github.com/teleleo-com/teleleo-chatgpt/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/teleleo-com/teleleo-chatgpt/releases/tag/v1.1.0
