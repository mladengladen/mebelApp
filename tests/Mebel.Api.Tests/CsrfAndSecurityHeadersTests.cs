using System.Text.Json;
using Mebel.Api.Filters;
using Mebel.Api.Middleware;
using Mebel.Application.Common.Options;
using Mebel.Application.Features.Auth;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Options;
using Xunit;

namespace Mebel.Api.Tests;

public sealed class CsrfAndSecurityHeadersTests
{
    [Fact]
    public async Task NonGet_Api_WithoutCsrfHeader_IsRejected()
    {
        var filter = new CsrfHeaderFilter(Options.Create(new CsrfOptions()));
        var http = new DefaultHttpContext();
        http.Request.Method = HttpMethods.Post;
        http.Request.Path = "/api/auth/login";

        var actionContext = new ActionContext(http, new RouteData(), new ActionDescriptor());
        var executing = new ActionExecutingContext(
            actionContext,
            new List<IFilterMetadata>(),
            new Dictionary<string, object?>(),
            controller: new object());

        var nextCalled = false;
        await filter.OnActionExecutionAsync(executing, () =>
        {
            nextCalled = true;
            return Task.FromResult(new ActionExecutedContext(
                actionContext,
                new List<IFilterMetadata>(),
                controller: new object()));
        });

        Assert.False(nextCalled);
        var result = Assert.IsType<JsonResult>(executing.Result);
        Assert.Equal(StatusCodes.Status403Forbidden, result.StatusCode);
        var json = JsonSerializer.Serialize(result.Value);
        Assert.Contains(AuthErrorCodes.CsrfHeaderMissing, json, StringComparison.Ordinal);
    }

    [Fact]
    public async Task NonGet_Api_WithCsrfHeader_Continues()
    {
        var options = new CsrfOptions();
        var filter = new CsrfHeaderFilter(Options.Create(options));
        var http = new DefaultHttpContext();
        http.Request.Method = HttpMethods.Post;
        http.Request.Path = "/api/auth/login";
        http.Request.Headers[options.HeaderName] = options.HeaderValue;

        var actionContext = new ActionContext(http, new RouteData(), new ActionDescriptor());
        var executing = new ActionExecutingContext(
            actionContext,
            new List<IFilterMetadata>(),
            new Dictionary<string, object?>(),
            controller: new object());

        var nextCalled = false;
        await filter.OnActionExecutionAsync(executing, () =>
        {
            nextCalled = true;
            return Task.FromResult(new ActionExecutedContext(
                actionContext,
                new List<IFilterMetadata>(),
                controller: new object()));
        });

        Assert.True(nextCalled);
        Assert.Null(executing.Result);
    }

    [Fact]
    public async Task Get_Api_WithoutCsrfHeader_Continues()
    {
        var filter = new CsrfHeaderFilter(Options.Create(new CsrfOptions()));
        var http = new DefaultHttpContext();
        http.Request.Method = HttpMethods.Get;
        http.Request.Path = "/api/public-settings";

        var actionContext = new ActionContext(http, new RouteData(), new ActionDescriptor());
        var executing = new ActionExecutingContext(
            actionContext,
            new List<IFilterMetadata>(),
            new Dictionary<string, object?>(),
            controller: new object());

        var nextCalled = false;
        await filter.OnActionExecutionAsync(executing, () =>
        {
            nextCalled = true;
            return Task.FromResult(new ActionExecutedContext(
                actionContext,
                new List<IFilterMetadata>(),
                controller: new object()));
        });

        Assert.True(nextCalled);
    }

    [Fact]
    public async Task SecurityHeadersMiddleware_SetsExpectedHeaders()
    {
        var middleware = new SecurityHeadersMiddleware(
            ctx =>
            {
                ctx.Response.StatusCode = 200;
                return Task.CompletedTask;
            },
            Options.Create(new SecurityHeadersOptions
            {
                ContentSecurityPolicy = "default-src 'self'",
                EnableHsts = true,
                HstsMaxAgeSeconds = 100
            }));

        var context = new DefaultHttpContext();
        context.Request.Scheme = "https";

        await middleware.InvokeAsync(context);

        Assert.Equal("nosniff", context.Response.Headers["X-Content-Type-Options"].ToString());
        Assert.Equal("default-src 'self'", context.Response.Headers["Content-Security-Policy"].ToString());
        Assert.Contains("max-age=100", context.Response.Headers["Strict-Transport-Security"].ToString());
    }
}
