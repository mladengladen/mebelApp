using Mebel.Application.Common.Options;
using Mebel.Application.Features.Auth;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;

namespace Mebel.Api.Filters;

/// <summary>Requires X-Requested-With: mebel-web on non-GET /api requests.</summary>
public sealed class CsrfHeaderFilter : IAsyncActionFilter
{
    private readonly CsrfOptions _options;

    public CsrfHeaderFilter(IOptions<CsrfOptions> options) => _options = options.Value;

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var request = context.HttpContext.Request;
        if (!request.Path.StartsWithSegments("/api"))
        {
            await next();
            return;
        }

        if (HttpMethods.IsGet(request.Method)
            || HttpMethods.IsHead(request.Method)
            || HttpMethods.IsOptions(request.Method)
            || HttpMethods.IsTrace(request.Method))
        {
            await next();
            return;
        }

        if (!request.Headers.TryGetValue(_options.HeaderName, out var values)
            || !string.Equals(values.ToString(), _options.HeaderValue, StringComparison.Ordinal))
        {
            context.Result = new JsonResult(new
            {
                code = AuthErrorCodes.CsrfHeaderMissing,
                message = "CSRF header is missing or invalid.",
                @params = (object?)null
            })
            {
                StatusCode = StatusCodes.Status403Forbidden
            };
            return;
        }

        await next();
    }
}
