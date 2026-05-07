-- SQL Server recreate script for BaseCore Sales.
-- Run this only when you want to delete all current data.

USE master;
GO

IF DB_ID(N'basecoresales') IS NOT NULL
BEGIN
    ALTER DATABASE basecoresales SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE basecoresales;
END
GO

CREATE DATABASE basecoresales;
GO

SELECT N'Database recreated successfully' AS [Status];
GO
