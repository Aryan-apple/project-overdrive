# Optional private drive server

This folder holds an optional Cloudflare Worker for the two-seat private drive.
Solo play does not use it. The game works without this server, without an
account and without a database.

The Worker handles `POST /api/drive`. It uses three bindings and settings:

| Name | Kind | Use |
| --- | --- | --- |
| `DB` | D1 database binding | Stores the single private-drive slot |
| `ASSETS` | Static assets binding | Serves the built `game/dist/` files |
| `STRADA_HOST_SHA256` | Secret | 64-character hex SHA-256 of `host/` plus the host ticket |

## Setup steps

Run these commands from this folder (`game/server/`) with a Cloudflare account
and Wrangler access. Build the game first so `../dist/` exists:

```sh
cd game
npm run build
cd server
```

1. Create the D1 database:

   ```sh
   npx wrangler d1 create project-overdrive-private-drive
   ```

   Copy the database ID into your Wrangler config as the `DB` binding.

2. Apply the schema to the remote database:

   ```sh
   npx wrangler d1 execute project-overdrive-private-drive --remote --file drizzle/0000_private_drive.sql
   ```

3. Create the host secret. Generate a host ticket and its hash:

   ```sh
   node -e "const c=require('node:crypto');const t=c.randomBytes(32).toString('base64url');console.log('ticket='+t);console.log('sha256='+c.createHash('sha256').update('host/'+t).digest('hex'))"
   ```

   Store the `sha256` value as the `STRADA_HOST_SHA256` secret:

   ```sh
   npx wrangler secret put STRADA_HOST_SHA256
   ```

   Keep the `ticket` value private. It is the host key for the private drive.

4. Add a Wrangler config for `index.js` with the `DB` binding, the `ASSETS`
   binding for `../dist`, and the Worker route `/api/drive` handled before
   static files. See the Cloudflare Workers documentation for your Wrangler
   version.

5. Deploy the Worker:

   ```sh
   npx wrangler deploy
   ```

6. Open the deployed site and try a private drive. Only the host needs the
   secret on the server. Each guest receives an invitation link from the host.

## Limits

- The relay keeps one room slot. It stores no accounts, names or driving log.
- The server is not deployed by this repository. If you deploy your own copy,
  you own its configuration, domain and database.
- Check the Worker tests with `npm test` in `game/`. The server code is in
  [index.js](index.js), and the schema is in
  [drizzle/0000_private_drive.sql](drizzle/0000_private_drive.sql).
