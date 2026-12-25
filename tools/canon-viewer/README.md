# Canon viewer

One page that reads the canon. The canon stays plain Markdown (a README and a `pages/` folder): no HTML copy is kept,
because the viewer renders each page in the browser with the docs' own renderer (`scripts/docs/render.mjs`) and the
canon's own look (`docs/canon/canon.css`). The same app works whether the Markdown comes from a folder on this machine
or from a bucket.

## Run it here

```
node tools/canon-viewer/serve.mjs                    # reads ../uma-canon, at http://127.0.0.1:4328
node tools/canon-viewer/serve.mjs --canon <folder> --port <port>
```

It is the `canon-viewer` launch entry too. What it does:

- every page in the README's "The pages" order, with "Start here" (the README) first
- search across every page, by section, words in any order (`/` to focus it, Esc to clear)
- links between pages and to a heading work: `#/world/the-five-homes`
- edit a page in any editor and every open viewer reloads it in place, keeping your place, and says so

It is read only, listens on this machine only, and serves nothing from the canon folder but `README.md` and
`pages/*.md`.

## What the app reads

| Route | What |
|---|---|
| `/canon/manifest.json` | The title and the page list: name, label, one line about it, when it last changed |
| `/canon/README.md` | The orientation page |
| `/canon/pages/<name>.md` | One page |
| `/canon/events` | Here only: a stream that names each page as it changes |

Those routes are the whole contract. Anything that answers them, a folder or a bucket, can sit behind the viewer.

## Moving the canon to a bucket

The plan, following how the platform's other private buckets are set up:

1. **One private bucket for the canon** with uniform access, public access prevention, and **object versioning on**.
   Versioning is the history git was giving: every save keeps the previous copy, and soft delete covers mistakes.
2. **Upload** is a sync of the folder (`gcloud storage rsync <canon folder> gs://<canon bucket> --recursive`, leaving
   out anything that isn't the README or a page), plus writing `manifest.json` from the same code `serve.mjs` uses.
3. **Serve** the viewer as a small Cloud Run service behind sign-in (only the owner, or named people). It serves this
   app and answers the three routes by reading the bucket with its own read-only account. The bucket never becomes
   public and never sends a page to anyone who hasn't signed in.
4. **Later, if wanted:** an edit mode in the viewer that saves a page straight to the bucket, so the canon is written
   where it is read, and a "history" view of a page from the bucket's versions.

Local stays as it is: the folder on this machine is the working copy, and the viewer reads it directly.

Not decided yet: the bucket's name and project, who signs in, and whether editing happens in the viewer or stays in
files and a sync.
