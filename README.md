# Ortho Deal Tracker

A website that tracks sports medicine and soft-tissue acquisitions to answer one question: what would a buyer pay for Miach Orthopaedics, maker of the BEAR ACL implant?

Built with plain HTML, CSS and JavaScript. There is nothing to install or compile.

## Run it

```bash
npm start
```

Then open http://localhost:4173.

## Add a deal

1. Open `data/deals.json` and copy an existing deal.
2. Change every field. Use `null` for anything that was not disclosed, and link a source for every number.
3. Update `lastReviewed` at the top of the file.
4. Run `npm run check` to catch mistakes.

Amounts are in millions of US dollars. `contingentUsdM` is the maximum extra payment if targets are met.

## Publish it

1. In VS Code, open the Source Control panel, commit, and choose **Publish to GitHub** as a public repository.
2. On GitHub, go to **Settings > Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
3. The site appears at `https://<username>.github.io/ortho-deal-tracker/` after a minute or two. Every later push updates it.

## Files

| File | Purpose |
|---|---|
| `data/deals.json` | The deals and their sources |
| `index.html` | Page structure and written text |
| `styles.css` | Design |
| `app.js` | Filters, chart, table and CSV download |
| `scripts/check-data.mjs` | Data checks |

## Limits

The list is selective and uses public sources only. Relevance ratings are judgments. This is an independent student project, not investment advice, and is not affiliated with Miach Orthopaedics.
