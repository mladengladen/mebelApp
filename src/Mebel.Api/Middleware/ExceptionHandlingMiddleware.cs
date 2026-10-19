using System.Text.Json;
using Mebel.Application.Common.Exceptions;

namespace Mebel.Api.Middleware;

public sealed class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ApplicationExceptionBase ex)
        {
            _logger.LogWarning(ex, "Application error {Code}", ex.Code);
            await WriteErrorAsync(context, StatusCodes.Status400BadRequest, ex.Code, ex.Message, ex.Params);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            var correlationId = context.Items[CorrelationIdMiddleware.HeaderName]?.ToString();
            await WriteErrorAsync(
                context,
                StatusCodes.Status500InternalServerError,
                "InternalError",
                "An unexpected error occurred.",
                new { correlationId });
        }
    }

    private static async Task WriteErrorAsync(
        HttpContext context,
        int status,
        string code,
        string message,
        object? @params)
    {
        context.Response.StatusCode = status;
        context.Response.ContentType = "application/json";
        var payload = new { code, message, @params };
        await context.Response.WriteAsync(JsonSerializer.Serialize(payload));
    }
}
