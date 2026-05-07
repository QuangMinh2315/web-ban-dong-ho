using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace BaseCore.Repository
{
    public class BaseCoreDbContextFactory : IDesignTimeDbContextFactory<BaseCoreDbContext>
    {
        public BaseCoreDbContext CreateDbContext(string[] args)
        {
            var connectionString = Environment.GetEnvironmentVariable("BASECORE_SQLSERVER")
                ?? "Server=DESKTOP-FNMVI5L;Database=basecoresales;Trusted_Connection=True;TrustServerCertificate=True;Encrypt=False;MultipleActiveResultSets=True;";

            var optionsBuilder = new DbContextOptionsBuilder<BaseCoreDbContext>();
            optionsBuilder.UseSqlServer(connectionString);

            return new BaseCoreDbContext(optionsBuilder.Options);
        }
    }
}
