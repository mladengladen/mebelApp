using Hangfire.Dashboard;
using Mebel.Application.Common.Constants;

namespace Mebel.Api.Filters;

public sealed class HangfireAdminAuthorizationFilter : IDashboardAuthorizationFilter
{
    public bool Authorize(DashboardContext context)
    {
        var http = context.GetHttpContext();
        if (http.Request.Cookies.TryGetValue(CookieNames.HangfireAdmin, out var cookie)
            && !string.IsNullOrWhiteSpace(cookie)
            && cookie == "admin")
        {
            return true;
        }

        return false;
    }
}
