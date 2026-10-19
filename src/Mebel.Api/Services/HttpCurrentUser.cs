using System.Security.Claims;
using Mebel.Application.Common.Constants;
using Mebel.Application.Common.Interfaces;

namespace Mebel.Api.Services;

public sealed class HttpCurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _http;

    public HttpCurrentUser(IHttpContextAccessor http) => _http = http;

    public int? UserId
    {
        get
        {
            var value = _http.HttpContext?.User?.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? _http.HttpContext?.User?.FindFirstValue(ClaimNames.UserId);
            return int.TryParse(value, out var id) ? id : null;
        }
    }

    public bool IsAuthenticated => _http.HttpContext?.User?.Identity?.IsAuthenticated == true;

    public bool IsAdmin => _http.HttpContext?.User?.IsInRole(Roles.Admin) == true;
}
