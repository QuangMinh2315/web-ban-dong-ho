# BaseCore Setup Notes

## Database

Runtime database provider is SQL Server.

Connection strings are read from:

- `BaseCore.APIService/appsettings.json`
- `BaseCore.AuthService/appsettings.json`

Key:

- `ConnectionStrings:SqlServer`

Default local value for this machine:

```json
"SqlServer": "Server=DESKTOP-FNMVI5L;Database=basecoresales;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True;"
```

If you use another SQL Server instance, change `Server=DESKTOP-FNMVI5L` to that instance name, for example `Server=localhost\\SQLEXPRESS`.

For runtime and EF Core design-time commands, you can also override the same value with:

```powershell
$env:BASECORE_SQLSERVER="Server=DESKTOP-FNMVI5L;Database=basecoresales;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=True;"
```

## Local Ports

- API Gateway: `http://localhost:5000`
- API Service: `http://localhost:5001`
- Auth Service: `http://localhost:5002`
- WebClient: `http://localhost:3000`

## Database Scripts

- `recreate-db.sql`: drops and recreates the SQL Server database.
- `database/watch_theme_seed_update.sql`: optional SQL Server script to insert/update watch-store data.

The services call `Database.EnsureCreated()` at startup, so they can create the schema automatically when the configured SQL Server login has permission. Product/category/master data is not seeded from `BaseCoreDbContext`; put the data in SQL Server directly or run the SQL script above.

To generate or apply EF Core migrations against SQL Server, use `BaseCoreDbContext`:

```powershell
dotnet ef migrations script -p BaseCore.Repository -s BaseCore.APIService -c BaseCoreDbContext
```
