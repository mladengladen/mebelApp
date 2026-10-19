namespace Mebel.Application.Common.Interfaces;

public interface ICurrentUser
{
    int? UserId { get; }
    bool IsAuthenticated { get; }
    bool IsAdmin { get; }
}
