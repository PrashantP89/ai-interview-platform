using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace WithAI.Api.Data;

public sealed class ApplicationDbContext(
    DbContextOptions<ApplicationDbContext> options)
    : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<PracticeAttempt> PracticeAttempts =>
        Set<PracticeAttempt>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<PracticeAttempt>(entity =>
        {
            entity.HasKey(attempt => attempt.Id);

            entity.Property(attempt => attempt.UserId)
                .IsRequired();

            entity.Property(attempt => attempt.ProblemId)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(attempt => attempt.Framework)
                .HasMaxLength(100)
                .IsRequired();

            entity.HasOne(attempt => attempt.User)
                .WithMany()
                .HasForeignKey(attempt => attempt.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(attempt => new
            {
                attempt.UserId,
                attempt.UpdatedAt
            });
        });
    }
}