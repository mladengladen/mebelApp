using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Mebel.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PromotionArticleDiscounts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<byte>(
                name: "DiscountType",
                table: "PromotionArticles",
                type: "tinyint",
                nullable: false,
                defaultValue: (byte)1);

            migrationBuilder.AddColumn<decimal>(
                name: "Value",
                table: "PromotionArticles",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 1m);

            migrationBuilder.Sql(
                """
                UPDATE pa
                SET pa.DiscountType = p.DiscountType,
                    pa.Value = p.Value
                FROM PromotionArticles pa
                INNER JOIN Promotions p ON p.Id = pa.PromotionId;
                """);

            migrationBuilder.AddCheckConstraint(
                name: "CK_PromotionArticles_Percent",
                table: "PromotionArticles",
                sql: "[DiscountType] <> 1 OR [Value] <= 100");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PromotionArticles_Value",
                table: "PromotionArticles",
                sql: "[Value] > 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_PromotionArticles_Percent",
                table: "PromotionArticles");

            migrationBuilder.DropCheckConstraint(
                name: "CK_PromotionArticles_Value",
                table: "PromotionArticles");

            migrationBuilder.DropColumn(
                name: "DiscountType",
                table: "PromotionArticles");

            migrationBuilder.DropColumn(
                name: "Value",
                table: "PromotionArticles");
        }
    }
}
