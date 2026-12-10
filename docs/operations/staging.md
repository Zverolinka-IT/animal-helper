# Isolated staging

The staff-only staging site serves the customer app at `/`, the operator app at
`/backoffice/`, and their APIs on the same origin. Both apps show a **TEST**
banner. Staging uses synthetic reports and public animal photos. The staging
customer build suppresses phone links and uses the sample map when a staging
Google Maps key is absent.

## Provisioning

1. In the Zverolinka team, use the separate `animal-helper-staging` project with
   root `apps/api` and Node 24. Configure a custom environment with slug
   `staging`, set it to track the `staging` Git branch, and bind a stable HTTPS
   domain to that environment. Turn on Vercel Authentication for the staging URL
   and verify access is restricted to the test team. Use the same hostname for
   passkey registration and subsequent testing.
2. Create an empty Neon project in Frankfurt with a database named
   `animal_helper_staging`. Use staging-only database credentials and a direct
   connection for migrations. Create a separate private Vercel Blob store in
   Frankfurt and connect it only to the staging project.
3. Configure the following variables on the Vercel **staging** environment. Keep
   credentials in the Vercel secret store.

| Variable                                                                  | Value                                                   |
| ------------------------------------------------------------------------- | ------------------------------------------------------- |
| `DATABASE_ENVIRONMENT`                                                    | `staging`                                               |
| `DATABASE_SSL_MODE`                                                       | `verify`                                                |
| `STAGING_DATABASE_HOST`                                                   | The staging project's direct Neon hostname              |
| `DATABASE_URL`                                                            | Staging database's pooled URL without TLS query options |
| `DATABASE_MIGRATION_URL`                                                  | Staging database's direct URL without TLS query options |
| `ADMIN_ORIGIN`                                                            | Exact staging HTTPS origin                              |
| `CAPABILITY_PEPPER`                                                       | Fresh random secret of at least 32 bytes encoded as hex |
| `BLOB_STORE_ID`, `STAGING_BLOB_STORE_ID`                                  | The same staging-only Blob store ID                     |
| `BLOB_READ_WRITE_TOKEN`                                                   | A read/write token for the staging-only Blob store      |
| `STAGING_GOOGLE_MAPS_API_KEY`                                             | Optional browser key restricted to the staging origin   |
| `ANIMAL_PHOTO_SUGGESTION_ENABLED`, `VITE_ANIMAL_PHOTO_SUGGESTION_ENABLED` | Set both to `1` for the AI pilot                        |

Blob OIDC rejected the custom `staging` environment, so use a token scoped to
its private store. The API checks that the token belongs to that store. AI
Gateway uses the staging project's Vercel OIDC credential and requires credits
for the configured Decisions model. The API caps staging inference at 30 calls
across all drafts between resets. Use a project-level AI Gateway budget where
available. Verify EU inference and zero data retention with a public photo.
Vercel runs scheduled jobs in its Production environment. Leave delivery
credentials and mail workers disconnected. A future email delivery test should
use a test inbox.

For live maps and address search, create a separate staging browser key in
Google Cloud. Restrict its website access to
`https://animal-helper-test-zverolinka.vercel.app/*` and its API access to Maps
JavaScript API, Places API (New), and Geocoding API. Set the key as
`STAGING_GOOGLE_MAPS_API_KEY` in the custom Vercel `staging` environment and
redeploy to include it in the customer bundle.

## Deploy and test

Once a GitHub organization admin grants the Vercel GitHub App access to this
repository and the staging project is linked, pushes to `staging` deploy the
test site. Production releases use `main` and the existing production projects.
The staging project only builds changes from the `staging` Git branch. Its build
applies migrations to the verified staging database before the site receives
traffic. Keep Vercel's automatic skipping of unaffected projects disabled for
this project. The build starts in `apps/api` and also builds `apps/customer`, so
customer-only changes must trigger staging deployments.

For a manual staging redeploy, run `pnpm staging:deploy` from the `staging`
branch with a Vercel CLI login and `STAGING_VERCEL_TEAM`,
`STAGING_VERCEL_ORG_ID`, `STAGING_VERCEL_PROJECT_ID`, and `STAGING_ORIGIN`. The
command deploys the current Git commit and checks the staging domain with and
without Vercel authentication.

Load the dedicated staging database variables before running
`pnpm admin:bootstrap --email <test-operator-email>`. Open the private setup
file and register a new passkey at the staging hostname. Then submit a synthetic
report with a public animal photo, confirm or change the suggestion, and verify
the report and private attachment in the staging operator app.

For interaction history, open a help screen, tap a phone number twice, try
another option, return, and submit the synthetic case. Staging phone buttons
record taps without calling. In the operator case, check the displayed contacts
and **Priebeh v aplikácii**. History is attached on submission as erasable case
data. Older cases have only the answers saved when they were submitted.

## Seed and reset

With the staging database variables and capability pepper loaded, run
`pnpm staging:seed` to create a sample injured-cat report. To clear reports and
their attachments and then reseed, pause staging report activity, load a
read/write token for the staging Blob store as `BLOB_READ_WRITE_TOKEN`, and run
`pnpm staging:reset --confirm`. The reset checks the Neon endpoint, database
name, and Blob token's store ID before changing data. It preserves staging
operator accounts, passkeys, and guidance. Clear browser site data if an open
tab still holds a draft from before the reset.
