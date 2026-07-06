using Microsoft.EntityFrameworkCore;
using Nusakarya.AQMS.Domain;

namespace Nusakarya.AQMS.Infrastructure;

public sealed class AqmsDbContext(DbContextOptions<AqmsDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<ControlledDocument> Documents => Set<ControlledDocument>();
    public DbSet<DocumentRevision> DocumentRevisions => Set<DocumentRevision>();
    public DbSet<QualityRecord> QualityRecords => Set<QualityRecord>();
    public DbSet<Audit> Audits => Set<Audit>();
    public DbSet<KpiReading> KpiReadings => Set<KpiReading>();
    public DbSet<Site> Sites => Set<Site>();
    public DbSet<MasterDataItem> MasterData => Set<MasterDataItem>();
    public DbSet<OperationalRecord> OperationalRecords => Set<OperationalRecord>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();
    public DbSet<OperationalAttachment> OperationalAttachments => Set<OperationalAttachment>();
    public DbSet<RecordApproval> RecordApprovals => Set<RecordApproval>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AppUser>().HasIndex(x => x.Username).IsUnique();
        modelBuilder.Entity<ControlledDocument>().HasIndex(x => x.Code).IsUnique();
        modelBuilder.Entity<QualityRecord>().HasIndex(x => x.RecordNumber).IsUnique();
        modelBuilder.Entity<Site>().HasIndex(x => x.Code).IsUnique();
        modelBuilder.Entity<MasterDataItem>().HasIndex(x => new { x.Type, x.Code }).IsUnique();
        modelBuilder.Entity<OperationalRecord>().HasIndex(x => x.RecordNumber).IsUnique();
        modelBuilder.Entity<OperationalRecord>().HasIndex(x => new { x.Module, x.Status, x.SiteId });
        modelBuilder.Entity<ActivityLog>().HasIndex(x => x.OccurredAt);
        modelBuilder.Entity<OperationalAttachment>().HasIndex(x => x.OperationalRecordId);
        modelBuilder.Entity<RecordApproval>().HasIndex(x => x.OperationalRecordId);
        modelBuilder.Entity<OperationalAttachment>().HasOne(x => x.OperationalRecord).WithMany().HasForeignKey(x => x.OperationalRecordId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<RecordApproval>().HasOne(x => x.OperationalRecord).WithMany().HasForeignKey(x => x.OperationalRecordId).OnDelete(DeleteBehavior.Cascade);
        modelBuilder.Entity<AppUser>().Property(x => x.PasswordHash).HasMaxLength(200);
        modelBuilder.Entity<ControlledDocument>().Property(x => x.ContentJson).HasColumnType("TEXT");
        modelBuilder.Entity<QualityRecord>().Property(x => x.DetailsJson).HasColumnType("TEXT");
        modelBuilder.Entity<Audit>().Property(x => x.ChecklistJson).HasColumnType("TEXT");
        modelBuilder.Entity<MasterDataItem>().Property(x => x.MetadataJson).HasColumnType("TEXT");
        modelBuilder.Entity<OperationalRecord>().Property(x => x.DataJson).HasColumnType("TEXT");
        modelBuilder.Entity<ActivityLog>().Property(x => x.PayloadJson).HasColumnType("TEXT");
    }
}
