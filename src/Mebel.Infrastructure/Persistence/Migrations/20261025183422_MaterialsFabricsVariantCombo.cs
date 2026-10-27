using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Mebel.Infrastructure.Persistence.Migrations
{
    /// <summary>
    /// Materials + Fabrics as first-class options; article-level defaults for price/dimensions;
    /// variants become (Material?, Fabric?, Color?) combinations with optional Custom* overrides.
    /// Stock is removed.
    ///
    /// Data handling (hand-written):
    /// - Article.Price / Width / Height / Depth come from the default (else lowest-id) active variant.
    /// - Variant Stock is dropped. Variant Price/Width/Height/Depth become CustomPrice/CustomWidth/...
    ///   overrides (NULL when equal to the article default).
    /// - Old uniqueness (article, colour, w, h, d) collapses to (article, material, fabric, colour):
    ///   variants that only differed by size are reduced to one live variant per (article, colour);
    ///   the others are soft-deleted (IsDeleted = 1) so UX_ArticleVariants_Combo can be created.
    /// - Old ArticleFabrics.ColorId rows move into ArticleColors, then ArticleFabrics is cleared
    ///   (FabricId is a different entity — colour ids must not become fabric ids).
    /// - Distinct ColorIds from variants also land in ArticleColors.
    /// </summary>
    public partial class MaterialsFabricsVariantCombo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ArticleFabrics_Colors_ColorId",
                table: "ArticleFabrics");

            migrationBuilder.DropIndex(
                name: "UX_ArticleVariants_Options",
                table: "ArticleVariants");

            migrationBuilder.DropCheckConstraint(
                name: "CK_ArticleVariants_Stock",
                table: "ArticleVariants");

            migrationBuilder.AddColumn<string>(
                name: "MaterialEn",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MaterialMk",
                table: "OrderItems",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Depth",
                table: "Articles",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Height",
                table: "Articles",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Price",
                table: "Articles",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "Width",
                table: "Articles",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true);

            // Copy defaults from the preferred active variant (default flag, else lowest Id).
            migrationBuilder.Sql("""
                ;WITH preferred AS (
                    SELECT
                        v.ArticleId,
                        v.Price,
                        v.Width,
                        v.Height,
                        v.Depth,
                        ROW_NUMBER() OVER (
                            PARTITION BY v.ArticleId
                            ORDER BY CASE WHEN v.IsDefault = 1 AND v.IsDeleted = 0 AND v.IsActive = 1 THEN 0 ELSE 1 END,
                                     CASE WHEN v.IsDeleted = 0 AND v.IsActive = 1 THEN 0 ELSE 1 END,
                                     v.Id) AS rn
                    FROM ArticleVariants v
                )
                UPDATE a
                SET
                    a.Price = p.Price,
                    a.Width = p.Width,
                    a.Height = p.Height,
                    a.Depth = p.Depth
                FROM Articles a
                INNER JOIN preferred p ON p.ArticleId = a.Id AND p.rn = 1;
                """);

            migrationBuilder.CreateTable(
                name: "ArticleColors",
                columns: table => new
                {
                    ArticleId = table.Column<int>(type: "int", nullable: false),
                    ColorId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticleColors", x => new { x.ArticleId, x.ColorId });
                    table.ForeignKey(
                        name: "FK_ArticleColors_Articles_ArticleId",
                        column: x => x.ArticleId,
                        principalTable: "Articles",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ArticleColors_Colors_ColorId",
                        column: x => x.ColorId,
                        principalTable: "Colors",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "Fabrics",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    NameMk = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    NameEn = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    HexCode = table.Column<string>(type: "nchar(7)", fixedLength: true, maxLength: 7, nullable: true),
                    ImgPath = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    SortOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Fabrics", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Materials",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    NameMk = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    NameEn = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    SortOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Materials", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ArticleMaterials",
                columns: table => new
                {
                    ArticleId = table.Column<int>(type: "int", nullable: false),
                    MaterialId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticleMaterials", x => new { x.ArticleId, x.MaterialId });
                    table.ForeignKey(
                        name: "FK_ArticleMaterials_Articles_ArticleId",
                        column: x => x.ArticleId,
                        principalTable: "Articles",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ArticleMaterials_Materials_MaterialId",
                        column: x => x.MaterialId,
                        principalTable: "Materials",
                        principalColumn: "Id");
                });

            // Move old "fabric as colour" + variant colours into ArticleColors.
            migrationBuilder.Sql("""
                INSERT INTO ArticleColors (ArticleId, ColorId)
                SELECT DISTINCT ArticleId, ColorId FROM ArticleFabrics
                UNION
                SELECT DISTINCT ArticleId, ColorId FROM ArticleVariants
                WHERE ColorId IS NOT NULL AND IsDeleted = 0;
                """);

            // Colour ids are not fabric ids — clear the junction before repointing the column.
            migrationBuilder.Sql("DELETE FROM ArticleFabrics;");

            migrationBuilder.RenameColumn(
                name: "ColorId",
                table: "ArticleFabrics",
                newName: "FabricId");

            migrationBuilder.RenameIndex(
                name: "IX_ArticleFabrics_Color",
                table: "ArticleFabrics",
                newName: "IX_ArticleFabrics_Fabric");

            // Price/dimensions become article defaults + optional per-variant overrides: a value equal to the
            // article default is not an override (NULL = use the article default); different values are kept.
            migrationBuilder.Sql("""
                UPDATE v SET
                    v.Width  = CASE WHEN v.Width  = a.Width  THEN NULL ELSE v.Width  END,
                    v.Height = CASE WHEN v.Height = a.Height THEN NULL ELSE v.Height END,
                    v.Depth  = CASE WHEN v.Depth  = a.Depth  THEN NULL ELSE v.Depth  END
                FROM ArticleVariants v
                JOIN Articles a ON a.Id = v.ArticleId;
                """);

            // Variant Price becomes the nullable CustomPrice override (same price as the article = no override).
            migrationBuilder.RenameColumn(
                name: "Price",
                table: "ArticleVariants",
                newName: "CustomPrice");

            migrationBuilder.AlterColumn<decimal>(
                name: "CustomPrice",
                table: "ArticleVariants",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldPrecision: 18,
                oldScale: 2);

            migrationBuilder.Sql("""
                UPDATE v SET v.CustomPrice = NULL
                FROM ArticleVariants v
                JOIN Articles a ON a.Id = v.ArticleId
                WHERE v.CustomPrice = a.Price;
                """);

            // The old unique index was (article, colour, width, height, depth); the new one is
            // (article, material, fabric, colour). Variants that differed only by size would collide, so keep
            // one live variant per (article, colour) (default / active / lowest id wins) and soft-delete the
            // rest. Orders keep pointing at the soft-deleted rows.
            migrationBuilder.Sql("""
                ;WITH ranked AS (
                    SELECT Id, ROW_NUMBER() OVER (
                        PARTITION BY ArticleId, ColorId
                        ORDER BY IsDefault DESC, IsActive DESC, Id) AS rn
                    FROM ArticleVariants
                    WHERE IsDeleted = 0
                )
                UPDATE v SET v.IsDeleted = 1, v.IsActive = 0, v.IsDefault = 0
                FROM ArticleVariants v
                JOIN ranked r ON r.Id = v.Id
                WHERE r.rn > 1;
                """);

            // Stock is no longer tracked.
            migrationBuilder.DropColumn(
                name: "Stock",
                table: "ArticleVariants");

            migrationBuilder.RenameColumn(
                name: "Width",
                table: "ArticleVariants",
                newName: "CustomWidth");

            migrationBuilder.RenameColumn(
                name: "Height",
                table: "ArticleVariants",
                newName: "CustomHeight");

            migrationBuilder.RenameColumn(
                name: "Depth",
                table: "ArticleVariants",
                newName: "CustomDepth");

            migrationBuilder.RenameIndex(
                name: "IX_ArticleVariants_ColorId",
                table: "ArticleVariants",
                newName: "IX_ArticleVariants_Color");

            migrationBuilder.AddColumn<int>(
                name: "FabricId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaterialId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Name",
                table: "ArticleVariants",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariants_Fabric",
                table: "ArticleVariants",
                column: "FabricId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariants_Material",
                table: "ArticleVariants",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "UX_ArticleVariants_Combo",
                table: "ArticleVariants",
                columns: new[] { "ArticleId", "MaterialId", "FabricId", "ColorId" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleColors_Color",
                table: "ArticleColors",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleMaterials_Material",
                table: "ArticleMaterials",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "UX_Fabrics_NameMk",
                table: "Fabrics",
                column: "NameMk",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UX_Materials_NameMk",
                table: "Materials",
                column: "NameMk",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleFabrics_Fabrics_FabricId",
                table: "ArticleFabrics",
                column: "FabricId",
                principalTable: "Fabrics",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_Fabrics_FabricId",
                table: "ArticleVariants",
                column: "FabricId",
                principalTable: "Fabrics",
                principalColumn: "Id");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_Materials_MaterialId",
                table: "ArticleVariants",
                column: "MaterialId",
                principalTable: "Materials",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ArticleFabrics_Fabrics_FabricId",
                table: "ArticleFabrics");

            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_Fabrics_FabricId",
                table: "ArticleVariants");

            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_Materials_MaterialId",
                table: "ArticleVariants");

            migrationBuilder.DropTable(
                name: "ArticleColors");

            migrationBuilder.DropTable(
                name: "ArticleMaterials");

            migrationBuilder.DropTable(
                name: "Fabrics");

            migrationBuilder.DropTable(
                name: "Materials");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_Fabric",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_Material",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "UX_ArticleVariants_Combo",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "MaterialEn",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "MaterialMk",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "FabricId",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "MaterialId",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "Name",
                table: "ArticleVariants");

            migrationBuilder.Sql("DELETE FROM ArticleFabrics;");

            migrationBuilder.RenameColumn(
                name: "CustomWidth",
                table: "ArticleVariants",
                newName: "Width");

            migrationBuilder.RenameColumn(
                name: "CustomHeight",
                table: "ArticleVariants",
                newName: "Height");

            migrationBuilder.RenameColumn(
                name: "CustomDepth",
                table: "ArticleVariants",
                newName: "Depth");

            migrationBuilder.RenameIndex(
                name: "IX_ArticleVariants_Color",
                table: "ArticleVariants",
                newName: "IX_ArticleVariants_ColorId");

            migrationBuilder.RenameColumn(
                name: "FabricId",
                table: "ArticleFabrics",
                newName: "ColorId");

            migrationBuilder.RenameIndex(
                name: "IX_ArticleFabrics_Fabric",
                table: "ArticleFabrics",
                newName: "IX_ArticleFabrics_Color");

            migrationBuilder.AddColumn<decimal>(
                name: "Price",
                table: "ArticleVariants",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<int>(
                name: "Stock",
                table: "ArticleVariants",
                type: "int",
                nullable: false,
                defaultValue: 0);

            // Restore variant price/dims: override when set, else the article default. (Stock is lost: 0.)
            migrationBuilder.Sql("""
                UPDATE v
                SET
                    v.Price = COALESCE(v.CustomPrice, a.Price),
                    v.Width = COALESCE(v.Width, a.Width),
                    v.Height = COALESCE(v.Height, a.Height),
                    v.Depth = COALESCE(v.Depth, a.Depth)
                FROM ArticleVariants v
                INNER JOIN Articles a ON a.Id = v.ArticleId;
                """);

            migrationBuilder.DropColumn(
                name: "CustomPrice",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "Depth",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "Height",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "Price",
                table: "Articles");

            migrationBuilder.DropColumn(
                name: "Width",
                table: "Articles");

            migrationBuilder.CreateIndex(
                name: "UX_ArticleVariants_Options",
                table: "ArticleVariants",
                columns: new[] { "ArticleId", "ColorId", "Width", "Height", "Depth" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.AddCheckConstraint(
                name: "CK_ArticleVariants_Stock",
                table: "ArticleVariants",
                sql: "[Stock] >= 0");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleFabrics_Colors_ColorId",
                table: "ArticleFabrics",
                column: "ColorId",
                principalTable: "Colors",
                principalColumn: "Id");
        }
    }
}
