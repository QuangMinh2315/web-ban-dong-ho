-- SQL Server diagnostics for BaseCore Sales.
-- This project currently creates schema with EF Core EnsureCreated(),
-- so __EFMigrationsHistory may not exist unless you later switch to migrations.

USE basecoresales;
GO

SELECT TABLE_NAME
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_TYPE = 'BASE TABLE'
  AND TABLE_NAME IN ('Orders', 'OrderDetails', 'Products', 'Categories');
GO

SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME IN ('Orders', 'OrderDetails')
ORDER BY TABLE_NAME, ORDINAL_POSITION;
GO
