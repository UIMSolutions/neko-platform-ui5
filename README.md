# neko-platform-ui5

## Platform cockpit

Extracted from the [existing cockpit](https://github.com/UIMSolutions/neko-platform/tree/4b74256660f079faa61cf1a8f0437ef7352b1741/frontend) with its original namespace, views, routes, translations and local OData metadata. The original source remains in place. The extracted login fails closed on missing endpoints and requests a router CSRF token before form submission. The backend still authenticates the user separately.

Route /odata/v4/platform/, transfer package downloads, /login, /account, /logout and /status to the same backend. Verify session cookie handling and both CSRF checks through the router before enabling writes.

## Development

Use Node.js 24. Run `npm ci`, `npm test`, then `npm run build`. The output under `cf/dist` includes the OpenUI5 runtime and theme. The initial build requires registry access or a populated cache. Keep dependency updates and offline runtime distribution under review.

`npm start` serves the UI on localhost for development. It does not proxy API calls. For integration tests serve the built directory at the origin root behind an authenticated reverse proxy with the routes in [xs-app.json](cf/xs-app.json). The backend owns tenant isolation, permissions and business rules.

## Cloud Foundry staging

This project uses a standalone SAP application router. It is not a managed Work Zone deployment. Review route names and availability of Node 24 in the target space. Provision XSUAA (application plan, [security descriptor](xs-security.json)) as `neko-platform-ui5-auth` and a destination service as `neko-platform-ui5-destination`. Configure an HTTPS destination named `neko-platform` with the appropriate identity mapping. Keep credentials outside Git.

After building, review [manifest.yml](manifest.yml) before running `cf push -f manifest.yml` in an authorized test space. The manifest stages only the cf directory. Test unauthenticated access, denied permissions, expired sessions and tenant separation against a real backend before release. CI builds and validates configuration without deploying.

