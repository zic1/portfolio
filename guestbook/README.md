# guestbook

the server that saves guestbook messages. runs free on cloudflare

## put it online (once)

1. make a free account at https://dash.cloudflare.com/sign-up
2. in this folder:

```sh
npm install
npx wrangler login
npx wrangler d1 create guestbook
```

3. copy the `database_id` it prints into `wrangler.jsonc` (replace `PASTE_DATABASE_ID_HERE`)
4. then:

```sh
npx wrangler d1 execute guestbook --remote --file=schema.sql
npx wrangler deploy
```

5. it prints an address like `https://guestbook.yourname.workers.dev`. paste it into `guestbook.url` in `src/config.ts`, then commit + push

## delete a message

see them all:

```sh
npx wrangler d1 execute guestbook --remote --command "SELECT id, name, text FROM messages ORDER BY at DESC LIMIT 20"
```

delete one (change 12 to the id):

```sh
npx wrangler d1 execute guestbook --remote --command "DELETE FROM messages WHERE id = 12"
```

## test locally

```sh
npx wrangler d1 execute guestbook --local --file=schema.sql
npm run dev
```

the site's dev server uses it automatically

blocked words and limits are at the top of `src/index.js`
