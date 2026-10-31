using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Mebel.Infrastructure.Persistence;

#nullable disable

namespace Mebel.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    [DbContext(typeof(AppDbContext))]
    [Migration("20261030192000_ArticleAttributeBilingual")]
    public partial class ArticleAttributeBilingual : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "KeyEn",
                table: "ArticleAttributes",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ValueEn",
                table: "ArticleAttributes",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "KeyEn",
                table: "ArticleAttributes");

            migrationBuilder.DropColumn(
                name: "ValueEn",
                table: "ArticleAttributes");
        }
    }
}
