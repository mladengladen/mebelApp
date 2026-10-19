namespace Mebel.Application.Features.Auth.Dtos;

public sealed class VerifyEmailRequest
{
    public string Token { get; set; } = string.Empty;
}
