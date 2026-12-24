# Peach CRM: clickable prototype

A static, clickable preview of **Peach CRM**: one place for every client, lead and conversation at Peach Marketing, built on the connections the agency already runs (website form, info@, MeetPeach, quotes, proposals, Peach Time, Orchard ad spend, Peach Drafts).

This is a staging preview to show the idea, not the application's source code. It has no server, no build step and no sign-in.

## Open it

- Locally: open `index.html` in a browser, or serve the folder (`python3 -m http.server 8787`) and open http://127.0.0.1:8787/.
- Hosted: enable GitHub Pages on this repository (branch `main`, folder `/`) and share the Pages URL.

## What's in it

| Screen | What it shows |
|---|---|
| **Home** | Each role's morning: today's meetings and tasks, decisions waiting, follow-up drafts, accounts to watch. |
| **Pipeline** | Seven stages, board or list. Inbound lands on its own; signed and expired move on their own; the rest is a person's call. |
| **Deal** | Value, owner, next step, the quote or proposal, the meeting, inbound triage, and the full timeline. |
| **Clients** | One record per organization with the Orchard id. Status, services, owner, last contact, health flags. |
| **Client** | Health (hours vs retainer, spend vs plan, renewal, last contact), people, deals, timeline, money (money roles only). |
| **Contacts** | People with their language and preferred channel. Drafts follow both. |
| **Follow-ups** | The agent's queue: drafts ready for review, suggestions, held, done. Nothing sends itself. |
| **Activity** | Every event from every connection in one timeline. |
| **Reports** | Pipeline by stage, signed by month, leads by source, signed by service, by owner, by language, lost reasons. |
| **Settings** | Connections and their state, stages and thresholds, who sees what, services and sources. |
| **About** | The pitch: why a CRM, why ours, how it fits what exists, a possible path, open questions. |

Use **View as** in the top bar to switch between the Partner, Account manager, Coordinator and Ops views. Fees appear for partners and accounts only, the same shape as Peach Time.

The **Ask Claude** button answers a handful of questions from the same data ("who haven't we talked to in 30 days?", "what's open with Hôtel Beauséjour Plage?", "log a call with Nadia at Riverstone"). It shows what the Claude connector would do with the same API and permissions as the screens.

## What's fictitious

Everything. The companies, people, amounts, dates and hours are invented. The team is shown by role (president, partner, accounts lead, coordinators, bookkeeper, ops) with made-up names. "Today" is pinned to Tuesday, January 12, 2027 so the screens read the same whenever you open them.

## What's switched off

Saving, sending, exports, sign-in and anything that needs a server. Moving between screens, the filters, the role switch and the Ask Claude examples work. Buttons that would save show a short note instead.

## Files

```
index.html   the shell
app.js       routing and every screen, rendered from the data
app.css      Peach brand tokens (Poppins, Baby Powder, Dark Peachy) and components
data.js      the fictitious dataset
assets/      the Peach mark, as delivered
```

Built with Claude Code, December 2026.
