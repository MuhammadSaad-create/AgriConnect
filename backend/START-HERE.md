# AgriConnect · Windows development

Open PowerShell in the extracted backend folder. Run one line at a time and stop if a command fails.

```powershell
npm.cmd ci
npm.cmd run build
node setup-local.mjs
node node_modules/typeorm/cli.js migration:show -d dist/database/data-source.js
npm.cmd run start:dev
```

The one-time helper uses your local postgres login on 127.0.0.1 port 5432. Enter the password when prompted. It creates the agriconnect_app role and agriconnect_aazain database, writes new local credentials to .env and runs ten migrations. Keep .env private. It stops on existing names. If setup stops after database creation, keep the database and .env for troubleshooting.

Check http://localhost:3001/api/health and http://localhost:3001/api/docs. The React origin is http://localhost:5173. On later starts, only run npm.cmd run start:dev.

## Optional local administrator

After successful migration, open another PowerShell window in the same backend folder and run the following once.

```powershell
node --env-file=.env seed-admin.mjs
```

Save the generated development login privately. Avoid sharing screenshots of that output. The database starts without Saad's accounts or listings.

## Changes from the shared archive

Registered MarketPricesModule, SmartMatchingModule and notification routes in AppModule. Registered MarketPrice and the tenth migration in the CLI data source. The admin seed uses a local example email. Excluded private environment settings, generated dependencies, build outputs, old repairs, backups and unrelated metadata. This copy is for local development.
