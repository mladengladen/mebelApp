using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Mebel.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SplitFabricMaterialFromStructure : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Structure materials stay on ArticleMaterials; do not map old variant MaterialId into FabricMaterials.
            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_Materials_MaterialId",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "UX_ArticleVariants_Combo",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_Material",
                table: "ArticleVariants");

            migrationBuilder.DropColumn(
                name: "MaterialId",
                table: "ArticleVariants");

            // Variants that previously differed only by structure MaterialId would collide on the new
            // (ArticleId, FabricMaterialId, FabricId, ColorId) unique index once FabricMaterialId is null.
            // Keep one live row per remaining combo (prefer default, then lowest Id).
            migrationBuilder.Sql("""
                ;WITH ranked AS (
                    SELECT Id,
                           ROW_NUMBER() OVER (
                               PARTITION BY ArticleId, FabricId, ColorId
                               ORDER BY CASE WHEN IsDefault = 1 THEN 0 ELSE 1 END, Id
                           ) AS rn
                    FROM ArticleVariants
                    WHERE IsDeleted = 0
                )
                UPDATE ArticleVariants
                SET IsDeleted = 1, IsActive = 0, IsDefault = 0
                WHERE Id IN (SELECT Id FROM ranked WHERE rn > 1);
                """);

            migrationBuilder.CreateTable(
                name: "FabricMaterials",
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
                    table.PrimaryKey("PK_FabricMaterials", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ArticleFabricMaterials",
                columns: table => new
                {
                    ArticleId = table.Column<int>(type: "int", nullable: false),
                    FabricMaterialId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticleFabricMaterials", x => new { x.ArticleId, x.FabricMaterialId });
                    table.ForeignKey(
                        name: "FK_ArticleFabricMaterials_Articles_ArticleId",
                        column: x => x.ArticleId,
                        principalTable: "Articles",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ArticleFabricMaterials_FabricMaterials_FabricMaterialId",
                        column: x => x.FabricMaterialId,
                        principalTable: "FabricMaterials",
                        principalColumn: "Id");
                });

            migrationBuilder.AddColumn<int>(
                name: "FabricMaterialId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ArticleFabricMaterials_FabricMaterial",
                table: "ArticleFabricMaterials",
                column: "FabricMaterialId");

            migrationBuilder.CreateIndex(
                name: "UX_FabricMaterials_NameMk",
                table: "FabricMaterials",
                column: "NameMk",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariants_FabricMaterial",
                table: "ArticleVariants",
                column: "FabricMaterialId");

            migrationBuilder.CreateIndex(
                name: "UX_ArticleVariants_Combo",
                table: "ArticleVariants",
                columns: new[] { "ArticleId", "FabricMaterialId", "FabricId", "ColorId" },
                unique: true,
                filter: "[IsDeleted] = 0");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_FabricMaterials_FabricMaterialId",
                table: "ArticleVariants",
                column: "FabricMaterialId",
                principalTable: "FabricMaterials",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ArticleVariants_FabricMaterials_FabricMaterialId",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "UX_ArticleVariants_Combo",
                table: "ArticleVariants");

            migrationBuilder.DropIndex(
                name: "IX_ArticleVariants_FabricMaterial",
                table: "ArticleVariants");

            migrationBuilder.DropTable(
                name: "ArticleFabricMaterials");

            migrationBuilder.DropTable(
                name: "FabricMaterials");

            migrationBuilder.DropColumn(
                name: "FabricMaterialId",
                table: "ArticleVariants");

            migrationBuilder.AddColumn<int>(
                name: "MaterialId",
                table: "ArticleVariants",
                type: "int",
                nullable: true);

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

            migrationBuilder.AddForeignKey(
                name: "FK_ArticleVariants_Materials_MaterialId",
                table: "ArticleVariants",
                column: "MaterialId",
                principalTable: "Materials",
                principalColumn: "Id");
        }
    }
}
