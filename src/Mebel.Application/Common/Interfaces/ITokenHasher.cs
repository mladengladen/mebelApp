namespace Mebel.Application.Common.Interfaces;

public interface ITokenHasher
{
    string Hash(string rawToken);
    string CreateRawToken();
}
