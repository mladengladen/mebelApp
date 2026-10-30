using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Mebel.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ArticleVariantImages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ArticleVariantImages",
                columns: table => new
                {
                    VariantId = table.Column<int>(type: "int", nullable: false),
                    ImageId = table.Column<int>(type: "int", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ArticleVariantImages", x => new { x.VariantId, x.ImageId });
                    table.ForeignKey(
                        name: "FK_ArticleVariantImages_ArticleImages_ImageId",
                        column: x => x.ImageId,
                        principalTable: "ArticleImages",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_ArticleVariantImages_ArticleVariants_VariantId",
                        column: x => x.VariantId,
                        principalTable: "ArticleVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariantImages_Image",
                table: "ArticleVariantImages",
                column: "ImageId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleVariantImages_Order",
                table: "ArticleVariantImages",
                columns: new[] { "VariantId", "SortOrder" });

            migrationBuilder.Sql(
                """
                INSERT INTO ArticleVariantImages (VariantId, ImageId, SortOrder)
                SELECT Id, ImageId, 0
                FROM ArticleVariants
                WHERE ImageId IS NOT NULL
                  AND NOT EXISTS (
                      SELECT 1 FROM ArticleVariantImages avi
                      WHERE avi.VariantId = ArticleVariants.Id AND avi.ImageId = ArticleVariants.ImageId);
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ArticleVariantImages");
        }
    }
}
