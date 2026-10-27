using Mebel.Domain.Entities;

namespace Mebel.Application.Common.Interfaces;

public interface IJwtTokenService
{
    string CreateAccessToken(User user);
}
