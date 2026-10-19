using Mebel.Domain.Enums;

namespace Mebel.Domain.Entities;

public class UserToken
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public UserTokenType Type { get; set; }
    public string TokenHash { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public DateTime? UsedAt { get; set; }
    public int? ReplacedByTokenId { get; set; }
    public DateTime CreatedAt { get; set; }

    public User User { get; set; } = null!;
    public UserToken? ReplacedByToken { get; set; }
}
