using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Mebel.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Removes Angles and Sizes (replaced by Width/Height/Depth in cm on variants), adds the article image
    /// gallery, variant default/image/custom SKU and article fabrics, and snapshots dimension/fabric text on order items.
    ///
    /// Data handling (hand-written; do not regenerate with renames):
    /// - OrderItems.Dimensions keeps the old SizeMk/SizeEn text.
    /// - Variant Width/Depth are parsed from size names shaped like "200x90 cm" (first number = width, second = depth).
    /// - Variants that become identical (same article, colour and dimensions, e.g. differed only by angle)
    ///   are soft-deleted except the first one, so the new unique index can be created.
    /// - Each article's old ImgPath becomes its first gallery image; the lowest-id active variant becomes the default.
    /// </summary>
    public partial class CatalogDimensionsGalleryFabrics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "UX_ArticleVariants_Options",
                table: "ArticleVariants");

            // ---- New columns ----
            migrationBuilder.AddColumn<string>(
                name: "CustomSku",
                table: "ArticleVariants",
                type: "nvarchar(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Width",
                table: "ArticleVariants",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Height",
                table: "ArticleVariants",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Depth",
                table: "ArticleVariants",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDefault",
                table: "ArticleVariants",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<int>(
                name: "ImageId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Dimensions",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FabricMk",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FabricEn",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            // ---- New tables ----
            migrationBuilder.CreateTable(
                name: "ArticleFabrics",
                columns: table => new
                {
                    ArticleId = table.Column<int>(type: "int", nullable: false),
                    ColorId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticleFabrics", x => new { x.ArticleId, x.ColorId });
                    table.ForeignKey(
                        name: "FK_ArticleFabrics_Articles_ArticleId",
                        column: x => x.ArticleId,
                        principalTable: "Articles",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ArticleFabrics_Colors_ColorId",
                        column: x => x.ColorId,
                        principalTable: "Colors",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "ArticleImages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ArticleId = table.Column<int>(type: "int", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    ImgPath = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    FillColor = table.Column<string>(type: "nvarchar(9)", maxLength: 9, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticleImages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ArticleImages_Articles_ArticleId",
                        column: x => x.ArticleId,
                        principalTable: "Articles",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_ArticleFabrics_Color",
                table: "ArticleFabrics",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleImages_Article",
                table: "ArticleImages",
                columns: new[] { "ArticleId", "SortOrder" });

            // ---- Data migration (before the old columns/tables are dropped) ----

            // Order history keeps the size text.
            migrationBuilder.Sql(
                "UPDATE OrderItems SET Dimensions = COALESCE(NULLIF(SizeMk, N''), NULLIF(SizeEn, N'')) " +
                "WHERE SizeMk IS NOT NULL OR SizeEn IS NOT NULL;");

            // Parse "200x90 cm" style size names into Width (first) and Depth (second).
            migrationBuilder.Sql(
                "UPDATE v SET " +
                "  Width = TRY_CAST(LTRIM(RTRIM(LEFT(s.NameMk, CHARINDEX('x', s.NameMk) - 1))) AS decimal(9,2)), " +
                "  Depth = TRY_CAST(LTRIM(RTRIM(REPLACE(SUBSTRING(s.NameMk, CHARINDEX('x', s.NameMk) + 1, 50), 'cm', ''))) AS decimal(9,2)) " +
                "FROM ArticleVariants v JOIN Sizes s ON s.Id = v.SizeId " +
                "WHERE s.NameMk LIKE '[0-9]%x[0-9]%';");

            // Variants that differed only by angle (or an unparsable size) would violate the new unique index.
            migrationBuilder.Sql(
                ";WITH d AS (" +
                "  SELECT Id, ROW_NUMBER() OVER (PARTITION BY ArticleId, ColorId, Width, Height, Depth ORDER BY Id) AS rn " +
                "  FROM ArticleVariants WHERE IsDeleted = 0) " +
                "UPDATE v SET IsDeleted = 1, IsActive = 0 " +
                "FROM ArticleVariants v JOIN d ON d.Id = v.Id WHERE d.rn > 1;");

            // Existing single article image becomes the first gallery image.
            migrationBuilder.Sql(
                "INSERT INTO ArticleImages (ArticleId, SortOrder, ImgPath, FillColor, CreatedAt) " +
                "SELECT Id, 0, ImgPath, NULL, SYSUTCDATETIME() FROM Articles " +
                "WHERE ImgPath IS NOT NULL AND LTRIM(RTRIM(ImgPath)) <> N'';");

            // Exactly one default per article: lowest-id active, non-deleted variant.
            migrationBuilder.Sql(
                "UPDATE v SET IsDefault = 1 FROM ArticleVariants v " +
                "WHERE v.IsDeleted = 0 AND v.IsActive = 1 AND v.Id = (" +
                "  SELECT MIN(v2.Id) FROM ArticleVariants v2 " +
                "  WHERE v2.ArticleId = v.ArticleId AND v2.IsDeleted = 0 AND v2.IsActive = 1);");

            // ---- Drop angles / sizes ----
            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_Angles_AngleId",
                table: "ArticleVariants");

            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_Sizes_SizeId",
                table: "ArticleVariants");

            migrationBuilder.DropTable(
                name: "Angles");

            migrationBuilder.DropTable(
                name: "Sizes");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_AngleId",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_SizeId",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "AngleId",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "SizeId",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "SizeMk",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "SizeEn",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "AngleMk",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "AngleEn",
                table: "OrderItems");

            // ---- New indexes / FK on variants ----
            migrationBuilder.CreateIndex(
                name: "UX_ArticleVariants_Options",
                table: "ArticleVariants",
                columns: new[] { "ArticleId", "ColorId", "Width", "Height", "Depth" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariants_Image",
                table: "ArticleVariants",
                column: "ImageId");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_ArticleImages_ImageId",
                table: "ArticleVariants",
                column: "ImageId",
                principalTable: "ArticleImages",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Structural rollback only: angle/size data and gallery/fabric rows are not restored.
            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_ArticleImages_ImageId",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "UX_ArticleVariants_Options",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_Image",
                table: "ArticleVariants");

            migrationBuilder.AddColumn<string>(
                name: "SizeMk",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SizeEn",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AngleMk",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "AngleEn",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.Sql("UPDATE OrderItems SET SizeMk = Dimensions, SizeEn = Dimensions WHERE Dimensions IS NOT NULL;");

            migrationBuilder.DropTable(
                name: "ArticleFabrics");

            migrationBuilder.DropTable(
                name: "ArticleImages");

            migrationBuilder.DropColumn(name: "CustomSku", table: "ArticleVariants");
            migrationBuilder.DropColumn(name: "Width", table: "ArticleVariants");
            migrationBuilder.DropColumn(name: "Height", table: "ArticleVariants");
            migrationBuilder.DropColumn(name: "Depth", table: "ArticleVariants");
            migrationBuilder.DropColumn(name: "IsDefault", table: "ArticleVariants");
            migrationBuilder.DropColumn(name: "ImageId", table: "ArticleVariants");

            migrationBuilder.DropColumn(name: "Dimensions", table: "OrderItems");
            migrationBuilder.DropColumn(name: "FabricMk", table: "OrderItems");
            migrationBuilder.DropColumn(name: "FabricEn", table: "OrderItems");

            migrationBuilder.AddColumn<int>(
                name: "AngleId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SizeId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Angles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    NameEn = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    NameMk = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Angles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Sizes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    NameEn = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    NameMk = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Sizes", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariants_AngleId",
                table: "ArticleVariants",
                column: "AngleId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariants_SizeId",
                table: "ArticleVariants",
                column: "SizeId");

            migrationBuilder.CreateIndex(
                name: "UX_ArticleVariants_Options",
                table: "ArticleVariants",
                columns: new[] { "ArticleId", "SizeId", "ColorId", "AngleId" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "UX_Angles_NameMk",
                table: "Angles",
                column: "NameMk",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UX_Sizes_NameMk",
                table: "Sizes",
                column: "NameMk",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_Angles_AngleId",
                table: "ArticleVariants",
                column: "AngleId",
                principalTable: "Angles",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_Sizes_SizeId",
                table: "ArticleVariants",
                column: "SizeId",
                principalTable: "Sizes",
                principalColumn: "Id");
        }
    }
}
