using Mebel.Application.Features.Auth.Dtos;

namespace Mebel.Application.Features.Auth;

public interface IAuthService
{
    Task RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default);
    Task VerifyEmailAsync(string rawToken, CancellationToken cancellationToken = default);
    Task ResendVerificationAsync(string email, CancellationToken cancellationToken = default);
    Task<AuthTokensResult> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
    Task<AuthTokensResult> RefreshAsync(string? rawRefreshToken, CancellationToken cancellationToken = default);
    Task LogoutAsync(string? rawRefreshToken, CancellationToken cancellationToken = default);
    Task ForgotPasswordAsync(string email, CancellationToken cancellationToken = default);
    Task ResetPasswordAsync(ResetPasswordRequest request, CancellationToken cancellationToken = default);
    Task ChangePasswordAsync(int userId, ChangePasswordRequest request, CancellationToken cancellationToken = default);
    Task<AuthUserDto> GetMeAsync(int userId, CancellationToken cancellationToken = default);
}
