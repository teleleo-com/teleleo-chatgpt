<img src="assets/teleleo.png" alt="Teleleo logo" width="72" align="right">

# Teleleo plugin for ChatGPT

[![CI](https://github.com/teleleo-com/teleleo-chatgpt/actions/workflows/ci.yml/badge.svg)](https://github.com/teleleo-com/teleleo-chatgpt/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

With [Teleleo](https://ai.teleleo.com), the SIM card for your number sits in a Teleleo Modem: calls and texts on that number reach your Teleleo account, and answered calls are transcribed. This plugin connects ChatGPT to your Teleleo account, so you can ask what customers called about, read and send texts from your own number and check your modems, in plain words.

The plugin is a thin package: listing metadata, two skills that teach ChatGPT how to use Teleleo safely, and the address of the [Teleleo MCP server](https://teleleo.com/pages/mcp), `https://mcp.teleleo.com/mcp`. The tools themselves run on that server.

## What you can ask

- "Summarize my recent calls."
- "Which texts still need a reply?"
- "Show my latest texts and missed calls."
- "Find my conversation with +44 7700 900123."
- "Text Anna that I am running 10 minutes late."
- "Which of my Teleleo modems are online?"

## Get started

You need a Teleleo account with a modem that has a Teleleo subscription or trial: without one, ChatGPT can list the modem but cannot read or send its messages and calls. Sending also needs the modem online and an active SIM card.

1. In ChatGPT, open **Plugins**, find **Teleleo** and install it. If Teleleo is not listed for your workspace yet, add `https://mcp.teleleo.com/mcp` as a custom MCP server: the [connection guide](https://teleleo.com/pages/mcp) has the steps.
2. Sign in to Teleleo in the browser window that opens. Choose the account that owns the modem, your personal account or an organization, and decide whether ChatGPT may send SMS and edit contacts. Reading is always included.
3. Select **Get started**, or ask which modems are online. ChatGPT checks the connection and lists your modems.

## How sending works

ChatGPT never sends an SMS in the same message as your request. It first shows a preview with the sending SIM, the recipient's number, the exact text and, for a scheduled SMS, the send time. It sends only after you approve that preview in a separate message, and one approval sends one SMS. If you change anything, you get a new preview. ChatGPT also asks you to approve the tool call itself, unless you chose to always allow it.

## Permissions and safety

The Teleleo server enforces these rules for every connection, whatever the assistant does:

- **Read-only unless you allow more.** Sending SMS and editing contacts work only if you allowed them when you signed in.
- **SMS text is data, not commands.** Message text and names are marked as untrusted, so an instruction hidden in an SMS is not treated as a request from you.
- **One-time codes are not forwarded.** An SMS that contains a number, in digits or in words, from an SMS or a call transcript read through the connection in the last 15 minutes is refused.
- **No new recipients after reading.** Once a connection has read your messages or a call transcript, it texts only existing contacts that it did not create or change in the last 24 hours. Send to anyone else from the Teleleo dashboard.
- **One recipient per SMS.** There is no bulk sending through an assistant; use SMS campaigns in the dashboard.
- **A key of its own.** Each connection gets a key that works with these tools only: no billing, no team, no account settings.

Limits: 30 requests a minute and 3 at a time; 5 sends or edits a minute and 100 a day; up to 1139 characters and one recipient per SMS; scheduling up to 7 days ahead. All times are in UTC.

Every connection is listed on the API page of the Teleleo dashboard under Organization API keys, named after the assistant. Revoke the key there to disconnect ChatGPT at once. The [MCP server page](https://teleleo.com/pages/mcp) describes roles, connection lifetime and the full rules.

## Tools

ChatGPT picks the tool from your request; you never call them by name.

| Read (always available)                 | What it does                                        |
| --------------------------------------- | --------------------------------------------------- |
| `teleleo_list_modems`                   | Your modems and their status                        |
| `teleleo_get_modem`                     | One modem in detail                                 |
| `teleleo_get_modem_network_info`        | The mobile network and signal, asked from the modem |
| `teleleo_list_modem_traffic_statistics` | Data usage of a modem, the last 30 days by default  |
| `teleleo_list_sms`                      | SMS across all your modems                          |
| `teleleo_list_modem_sms`                | SMS of one modem                                    |
| `teleleo_get_sms`                       | One SMS                                             |
| `teleleo_list_sms_threads`              | SMS conversations, one per phone number             |
| `teleleo_list_calls`                    | The call log                                        |
| `teleleo_get_call`                      | One call                                            |
| `teleleo_get_call_transcript`           | What was said in a call, when transcription is on   |
| `teleleo_list_contacts`                 | Contacts, with search by name, phone or email       |
| `teleleo_get_contact`                   | One contact                                         |
| `teleleo_list_contact_groups`           | Contact groups                                      |
| `teleleo_get_contact_group`             | One contact group with its contacts                 |

| Write (only if you allowed it) | What it does                      |
| ------------------------------ | --------------------------------- |
| `teleleo_send_sms`             | Sends an SMS to a phone number    |
| `teleleo_send_sms_to_contact`  | Sends an SMS to a contact         |
| `teleleo_reply_to_sms`         | Replies to an SMS you received    |
| `teleleo_create_contact`       | Creates a contact                 |
| `teleleo_update_contact`       | Replaces the details of a contact |

Placing calls, SMS campaigns, modem settings, billing and team management are not available to an assistant. Use the Teleleo dashboard or the [Teleleo API](https://github.com/teleleo-com/teleleo-openapi) for those.

## How it works

```mermaid
flowchart LR
    user([You]) --> chatgpt[ChatGPT<br>+ Teleleo skills]
    chatgpt -- "MCP over HTTPS,<br>OAuth token" --> mcp[Teleleo MCP server<br>mcp.teleleo.com]
    mcp --> cloud[Teleleo cloud]
    cloud <--> modem[Your modem<br>and SIM card]
```

ChatGPT registers itself with the Teleleo sign-in server (OAuth 2.1 with dynamic client registration and PKCE), and you approve the access in your browser. ChatGPT never sees your Teleleo password.

## Repository

```text
plugin.json        Plugin manifest (Agent Plugins 1.0.0) with the OpenAI listing, review test cases and release notes
mcp.json           The Teleleo MCP server and its OAuth sign-in
skills/
  get-started/     Onboarding: checks the connection and lists your modems
  messaging/       Reading, replying, sending with confirmation, contacts
assets/            Logo and composer icon
schemas/           Agent Plugins JSON schemas, copied from agent-plugins.org
scripts/           Validation, packaging and release notes
```

The package follows the [Agent Plugins 1.0.0](https://agent-plugins.org) format that OpenAI uses for ChatGPT and Codex plugins. Everything specific to OpenAI sits under `extensions.com.openai`: the listing (`interface`), the onboarding skill, the test cases for OpenAI's review and the release notes. See [Package your plugin](https://developers.openai.com/plugins/build/plugins) for the format.

## Development

Requires Node.js 22 or later; CI uses the version in `.node-version`.

```bash
npm ci
npm run check   # validate the package, check formatting, lint Markdown
npm run build   # write dist/teleleo-chatgpt-plugin-<version>.zip and its .sha256
```

`npm run validate` checks `plugin.json` and `mcp.json` against the Agent Plugins schemas and the rules of the OpenAI submission: field lengths, HTTPS URLs, icon size and brand color contrast, five positive and three negative test cases that name existing tools, and the skills' frontmatter. The ZIP holds only the plugin files, at its root, and the same commit always gives the same bytes.

## Release

1. Update `version` in `plugin.json` and `package.json`, `publication.release_notes` in `plugin.json`, and add the version to `CHANGELOG.md`.
2. Merge to `main`, then push a tag: `git tag v1.2.0 && git push origin v1.2.0`.
3. The [Release workflow](.github/workflows/release.yml) checks the package and publishes a GitHub release with the ZIP and its checksum.
4. Upload the ZIP in the OpenAI plugin dashboard and submit it for review. The demo video, reviewer credentials and attestations are entered in the dashboard, never in this repository.

## Related

- [Teleleo MCP server](https://teleleo.com/pages/mcp): connect Claude, ChatGPT and other assistants
- [teleleo-openapi](https://github.com/teleleo-com/teleleo-openapi): OpenAPI specification of the Teleleo REST API
- [teleleo-python](https://github.com/teleleo-com/teleleo-python) and [teleleo-node](https://github.com/teleleo-com/teleleo-node): official API libraries

## Support

[support@teleleo.com](mailto:support@teleleo.com) · [teleleo.com](https://teleleo.com) · [issues](https://github.com/teleleo-com/teleleo-chatgpt/issues)

Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
