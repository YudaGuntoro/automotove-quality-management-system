using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Domain;
using Nusakarya.AQMS.Infrastructure;

namespace Nusakarya.AQMS.Tests;

public sealed class AqmsSystemTests
{
    private static AqmsDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<AqmsDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AqmsDbContext(options);
    }

    [Fact]
    public async Task Seed_creates_complete_document_hierarchy()
    {
        await using var db = CreateContext();
        await DatabaseSeeder.SeedAsync(db);

        Assert.Equal(162, await db.Documents.CountAsync());
        Assert.Equal(14, await db.Documents.CountAsync(x => x.Level == "L1"));
        Assert.Equal(45, await db.Documents.CountAsync(x => x.Level == "SOP"));
        Assert.All(await db.Documents.ToListAsync(), document =>
        {
            Assert.False(string.IsNullOrWhiteSpace(document.IsoClauses));
            Assert.False(string.IsNullOrWhiteSpace(document.IatfClauses));
            Assert.Contains("\"purpose\"", document.ContentJson);
            Assert.Contains("\"clauseCrossReference\"", document.ContentJson);
        });
    }

    [Fact]
    public async Task Dashboard_returns_seeded_manufacturing_kpis()
    {
        await using var db = CreateContext();
        await DatabaseSeeder.SeedAsync(db);
        var service = new AqmsService(db);

        var dashboard = await service.GetDashboardAsync(default);

        Assert.Equal(162, dashboard.TotalDocuments);
        Assert.Equal(84.6m, dashboard.Oee);
        Assert.Contains(dashboard.Kpis, x => x.KpiCode == "PPM");
        Assert.True(dashboard.RecentActions.Count > 0);
    }

    [Fact]
    public async Task Seed_creates_every_operational_module_and_shared_master_data()
    {
        await using var db = CreateContext();
        await DatabaseSeeder.SeedAsync(db);

        Assert.Equal(OperationalModuleCatalog.All.Count, await db.OperationalRecords.Select(x => x.Module).Distinct().CountAsync());
        Assert.True(await db.MasterData.CountAsync() >= 20);
        Assert.True(await db.Sites.CountAsync() >= 2);
        Assert.All(await db.OperationalRecords.ToListAsync(), record =>
        {
            Assert.NotNull(OperationalModuleCatalog.Find(record.Module));
            Assert.False(string.IsNullOrWhiteSpace(record.RecordNumber));
            Assert.False(string.IsNullOrWhiteSpace(record.DataJson));
        });
    }

    [Theory]
    [InlineData("Admin@123")]
    [InlineData("Quality@123")]
    public void Password_hash_is_salted_and_verifiable(string password)
    {
        var hash = DatabaseSeeder.Hash(password);
        Assert.NotEqual(password, hash);
        Assert.NotEqual(hash, DatabaseSeeder.Hash(password));
        Assert.True(DatabaseSeeder.VerifyPassword(password, hash));
        Assert.False(DatabaseSeeder.VerifyPassword(password + "x", hash));
    }
}
