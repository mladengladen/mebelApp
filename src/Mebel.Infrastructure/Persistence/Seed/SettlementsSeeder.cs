using System.Globalization;
using System.Text;
using Mebel.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Mebel.Infrastructure.Persistence.Seed;

public sealed class SettlementsSeeder
{
    private readonly AppDbContext _db;

    public SettlementsSeeder(AppDbContext db) => _db = db;

    public async Task SeedAsync(CancellationToken cancellationToken)
    {
        var csvPath = FindCsvPath();
        if (csvPath is null)
        {
            return;
        }

        var lines = await File.ReadAllLinesAsync(csvPath, Encoding.UTF8, cancellationToken);
        var existing = await _db.Settlements
            .Select(s => new { s.Name, s.Municipality })
            .ToListAsync(cancellationToken);
        var existingSet = existing.Select(e => (e.Name, e.Municipality ?? "")).ToHashSet();

        foreach (var line in lines.Skip(1))
        {
            if (string.IsNullOrWhiteSpace(line))
            {
                continue;
            }

            var parts = ParseCsvLine(line);
            if (parts.Count < 1)
            {
                continue;
            }

            var name = parts[0].Trim();
            var municipality = parts.Count > 1 ? parts[1].Trim() : null;
            if (string.IsNullOrEmpty(name))
            {
                continue;
            }

            var key = (name, municipality ?? "");
            if (existingSet.Contains(key))
            {
                continue;
            }

            _db.Settlements.Add(new Settlement
            {
                Name = name,
                Municipality = string.IsNullOrEmpty(municipality) ? null : municipality,
                IsActive = true
            });
            existingSet.Add(key);
        }

        await _db.SaveChangesAsync(cancellationToken);
    }

    private static string? FindCsvPath()
    {
        var candidates = new[]
        {
            Path.Combine(AppContext.BaseDirectory, "Seed", "settlements.csv"),
            Path.Combine(Directory.GetCurrentDirectory(), "Seed", "settlements.csv"),
            Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", "..", "Seed", "settlements.csv")),
            Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "Seed", "settlements.csv"))
        };

        return candidates.FirstOrDefault(File.Exists);
    }

    private static List<string> ParseCsvLine(string line)
    {
        var result = new List<string>();
        var current = new StringBuilder();
        var inQuotes = false;
        foreach (var ch in line)
        {
            if (ch == '"')
            {
                inQuotes = !inQuotes;
                continue;
            }

            if (ch == ',' && !inQuotes)
            {
                result.Add(current.ToString());
                current.Clear();
                continue;
            }

            current.Append(ch);
        }

        result.Add(current.ToString());
        return result;
    }
}
