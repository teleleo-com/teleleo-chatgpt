# Contributing

Thanks for helping improve the Teleleo plugin for ChatGPT. Bug reports and pull requests are welcome.

## Before you start

- For a problem with your account, modem or SIM card, contact [Teleleo support](https://teleleo.com/pages/contact-us) instead of opening an issue.
- For a larger change, open an issue first so we can agree on the approach.
- Never include SMS text, phone numbers, tokens or other personal data in issues, commits or test cases.

## Making a change

1. Fork the repository and create a branch.
2. Run `npm ci`.
3. Make the change. Keep all text in English. Skills are instructions for the model: short, specific sentences work best.
4. Run `npm run check`. Use `npm run format` to fix formatting.
5. Add a line to the `Unreleased` section of `CHANGELOG.md` for anything users notice.
6. Open a pull request.

Tool names in skills and test cases must exist on the Teleleo MCP server; `npm run validate` checks them against the list in `scripts/validate.mjs`. When the server gains or loses a tool, update that list and the table in `README.md`.

## Releases

Maintainers release by tagging `vX.Y.Z`, as described in the [README](README.md#release). OpenAI reviews each new version before it reaches users.
