# Actimo360 Web SDK — React example

A React app that shows what [`@actimo360/web-sdk`](https://github.com/Actimo360/Actimo360-Web-SDK)
can do. Fill in your server, ids, customer and tags on the left; the Help Centers render on the
right, as many as you like, each with its own tree and tags.

| Left                                                | Right                                             |
| --------------------------------------------------- | ------------------------------------------------- |
| Server address, tenant, portal                      | One live Help Center per configuration            |
| A card per Help Center: tree id, topic and ticket tags | `idle` / `loading` / `ready` / `error` per panel  |
| The customer: name, email, phone, id, tokens        | Every event the SDK reported, newest first        |
| Ticket fields to fill in advance                    | The SDK calls your app would make, ready to paste |

Everything you type is applied through the real SDK — there is no mock layer in the app itself.
Press **Enter** or click away from a field to apply it.

## Run it

```sh
npm install
npm run dev            # http://localhost:5173
```

Copy `.env.example` to `.env` and fill it in. `HELP_CENTER_PROXY` is your Actimo360 server; the
rest prefills the form. Restart `npm run dev` after changing it, and leave **Base URL** empty.

An Actimo360 server only lets websites on its allowed list show the Help Center. The proxy serves
the Help Center from this app's own address, so it opens on any localhost port. If you type a
**Base URL** instead, that server must have this app's exact address, port included, on the
portal's allowed list, or the panel stays empty and the demo says **Still not open** after 15
seconds. The SDK reports no error for this: a browser does not say why a frame stayed empty.

The proxy is enough to open and browse the Help Center. Verifying a signed-in customer still needs
this app's address on the allowed list: the server answers `403 Origin or referer not allowed`
otherwise.

The proxy only exists in `npm run dev`. A build talks to the server directly, like a real website:
it needs no `baseUrl` for the live server, but its address must be on the allowed list.

### Without a server

A stand-in server is included, so the demo can be shown before a real one is reachable:

```sh
npm run mock           # http://localhost:4190, in a second terminal
```

Put `http://localhost:4190` in **Base URL**. Any tenant, portal and tree work; the page it serves
prints the context the SDK sent it. Two tree ids behave specially: `silent` never reports itself
ready (so you can show **Still not open**), and `refresh` asks for a new token once (so you can show
`onRefreshToken`).

## Installing the SDK

While the package is not on npm yet, this repository carries the exact tarball `npm publish`
would upload:

```jsonc
// package.json
"dependencies": {
  "@actimo360/web-sdk": "file:vendor/actimo360-web-sdk-1.0.0.tgz"
}
```

`npm install` unpacks it into `node_modules/@actimo360/web-sdk` with nothing but `dist/`,
`README.md`, `CHANGELOG.md` and `LICENSE` — exactly what a customer receives — so imports,
types and the `exports` map all resolve the way they will after publishing.

To refresh it from a local checkout of the SDK:

```sh
npm run sdk:sync                          # ../../WEB-SDK/Actimo360-Web-SDK
npm run sdk:sync -- ../path/to/the/sdk    # somewhere else
```

That rebuilds the SDK, repacks it, and reinstalls it here.

**Once the package is published**, this becomes an ordinary install and nothing else changes:

```sh
npm uninstall @actimo360/web-sdk
npm install @actimo360/web-sdk
rm -rf vendor scripts/sync-sdk.mjs
```

## How the integration works

Two pieces are all a real app needs. The rest of `src/` is the demo's own interface.

### One `Actimo360`, created once

```ts
// src/help-center.ts in your own app
import { Actimo360 } from '@actimo360/web-sdk';

export const actimo360 = new Actimo360();
```

That uses the live Actimo360 server. For another one, such as a test server, pass its address:
`new Actimo360({ baseUrl: 'https://crm.example.com' })`.

Safe at module scope and during server rendering: it stores its options and touches nothing else.
This demo builds it inside `App.tsx` instead, because the server address is one of the fields in
the form.

### `src/useHelpCenter.ts` — the React binding

Copy this file into your own app. It is not demo-specific.

```tsx
const { ref, state, error, slow } = useHelpCenter({
  actimo360,
  ids: { tenantSlug: 'acme', portalId: 'support', treeId: 'faq' },
  user: signedIn ? { email: 'alex@example.com' } : null,
  token: () => auth.accessToken(),
  categoryTags: ['vip'],
  filterTags: billingOnly ? ['billing'] : []
});

return <div ref={ref} style={{ height: 600 }} />;
```

It mounts and renders the Help Center when the element appears, unmounts it when the component
goes away, and keeps the user, tokens, tags and ticket fields in step with the props. The SDK's
tag API adds and removes one tag at a time, so the hook sends the difference whenever the arrays
change.

`slow` turns true when the Help Center has not opened after 15 seconds (`slowAfterMs`), so you can
show a fallback. The SDK sets no time limits of its own.

The element you attach `ref` to **must have a height** — the Help Center fills it.

`src/components/HelpCenterPanel.tsx` shows the hook in use: a header with the live state, the
element the Help Center fills, and buttons for `unmount()` and `destroy()`.

## Things worth demonstrating

| Do this                                       | What the SDK does                                                 |
| --------------------------------------------- | ----------------------------------------------------------------- |
| Add a second Help Center with another tree id | A second, independent instance with its own user, tags and frame  |
| Tick **Signed in**                            | Reloads each frame as an authenticated view and sends the customer |
| Change **Topic tags**                         | Reloads, with the tags in the frame's address                     |
| Change **Ticket tags**                        | Sent to the open frame — no reload                                |
| Press **Unmount**                             | Takes the frame off the screen, keeping every setting             |
| Press **Destroy and rebuild**                 | `destroy()`, then a brand new Help Center from the SDK            |
| Give two Help Centers the same ids and label  | A warning: the SDK treats them as one                             |
| Open the **Code** tab                         | The SDK calls that match the form, ready to paste                 |

## Notes

- Tokens you type are never written to this browser's storage. Everything else in the form is,
  so a reload keeps your setup.
- React Strict Mode is on. The SDK returns the same Help Center for the same ids, so the double
  effect continues with the existing one instead of building a second frame.
- `npm run build` typechecks and bundles; `npm run typecheck` checks on its own.

## Licence

GPL-3.0-only, the same as the SDK. See [LICENSE](LICENSE).
