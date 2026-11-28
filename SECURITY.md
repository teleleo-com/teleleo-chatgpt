# Security policy

Please report vulnerabilities in this plugin, the Teleleo MCP server or the Teleleo API privately, not in a public issue:

- on GitHub: [Report a vulnerability](https://github.com/teleleo-com/teleleo-chatgpt/security/advisories/new) on the Security tab of this repository;
- or by email to [support@teleleo.com](mailto:support@teleleo.com) with "Security" in the subject.

Include the steps to reproduce and the plugin version.

This repository holds no secrets: the plugin signs in with OAuth, and ChatGPT registers its own client with the Teleleo sign-in server. Never paste an access token, an API key, SMS text or phone numbers into an issue or a pull request.

If you think a ChatGPT connection was misused, revoke its key on the API page of the Teleleo dashboard (Organization API keys). The connection stops working at once.
