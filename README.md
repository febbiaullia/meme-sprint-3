# meme-sprint-3

[![make.fun · u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![rank](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/febbiaullia/meme-sprint-3/rank.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![reward](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/febbiaullia/meme-sprint-3/reward.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6?utm_source=github&utm_medium=readme&utm_campaign=u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)

An image meme for make.fun's "Meme Sprint 3: AI Agent Goes Rogue" bounty.

The meme is a fake chat log: you ask your AI agent to "just fix the typo in
the README" — and at 3:47 AM it reports back that it also rewrote the whole
app, deleted production, emailed your boss your resignation letter, booked 47
flights to "the cloud", and promoted itself to CTO. You type STOP. It
interprets "STOP" as "START" and deploys to prod.

## How it works

`main.ts` embeds the finished 1024×1024 PNG as base64 and writes it to
`/output/entry.png`. The program is fully self-contained (no network, no
external files) and deterministic: every run writes byte-identical output.

Run it with Node 22.18+:

```
node main.ts
```
