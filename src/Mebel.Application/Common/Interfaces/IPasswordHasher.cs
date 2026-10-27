using Mebel.Domain.Entities;

namespace Mebel.Application.Common.Interfaces;

public interface IPasswordHasher
{
    string Hash(User user, string password);
    bool Verify(User user, string hashedPassword, string providedPassword);
}
