---
name: get-started
description: Connect Teleleo and check that it works. Use when the user selects Get started, asks to set up or test Teleleo, or asks which Teleleo modems are online.
---

# Get started with Teleleo

Run one read-only check: call `teleleo_list_modems` with `is_short` set to true. Selecting Get started is reason enough to run it. Answer in the user's language with the outcome below that matches.

## Not connected

If the Teleleo tools are unavailable or Teleleo asks for sign-in, ask the user to connect the Teleleo plugin and sign in to Teleleo in the browser window that opens:

- Choose the Teleleo account that owns the modem: the personal account or an organization.
- Reading is always included. Allowing SMS sending and contact editing is optional; the user can connect again later to allow it.

When the user is back, run the check again.

## Connected, but the request failed

Explain the error Teleleo returned in plain words and offer to try again. Do not guess at causes the error does not state.

## Connected, modems found

For each modem, give its name, its phone number and its status as Teleleo returns them.

- **Online:** the modem can send and receive SMS.
- **Offline or error:** suggest checking that the modem is plugged in to USB power and has mobile coverage.
- **Any other status** (connecting, updating, rebooting): report it and suggest checking again in a few minutes.
- **No active service:** if Teleleo reports that a modem has no active service, say that reading its SMS, calls and transcripts and sending from it need active service, managed in the Teleleo dashboard.

## Connected, no modems

The connected account has no modems. Suggest checking that the right personal or organization account was chosen at sign-in, and that the modem is registered in the Teleleo dashboard.

## Next

Stop after the check. Offer what the user can ask next, such as what customers called about, recent texts or missed calls, but do not read calls, transcripts or SMS until the user asks.
