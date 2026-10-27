using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Users;
using Mebel.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Admin;

public sealed class UsersController : AdminApiControllerBase
{
    private readonly IAdminUserService _users;
    private readonly ICurrentUser _current;

    public UsersController(IAdminUserService users, ICurrentUser current)
    {
        _users = users;
        _current = current;
    }

    [HttpGet]
    [ProducesResponseType(typeof(AdminUserListResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminUserListResponse>> List(
        [FromQuery] string? search,
        [FromQuery] UserRole? role,
        [FromQuery] bool? isActive,
        [FromQuery] bool? isOrderingBlocked,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 24,
        CancellationToken cancellationToken = default)
    {
        var result = await _users.ListAsync(
            new AdminUserListQuery
            {
                Search = search,
                Role = role,
                IsActive = isActive,
                IsOrderingBlocked = isOrderingBlocked,
                Page = page,
                PageSize = pageSize,
            },
            cancellationToken);
        return Ok(result);
    }

    [HttpPost("{id:int}/active")]
    [ProducesResponseType(typeof(AdminUserListItemDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminUserListItemDto>> SetActive(
        int id,
        [FromBody] AdminSetUserActiveRequest body,
        CancellationToken cancellationToken)
    {
        var adminId = RequireAdminId();
        var updated = await _users.SetActiveAsync(id, adminId, body.IsActive, cancellationToken);
        return Ok(updated);
    }

    [HttpPost("{id:int}/ordering-block")]
    [ProducesResponseType(typeof(AdminUserListItemDto), StatusCodes.Status200OK)]
    public async Task<ActionResult<AdminUserListItemDto>> SetOrderingBlocked(
        int id,
        [FromBody] AdminSetOrderingBlockedRequest body,
        CancellationToken cancellationToken)
    {
        var adminId = RequireAdminId();
        var updated = await _users.SetOrderingBlockedAsync(
            id,
            adminId,
            body.IsOrderingBlocked,
            cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SoftDelete(int id, CancellationToken cancellationToken)
    {
        var adminId = RequireAdminId();
        await _users.SoftDeleteAsync(id, adminId, cancellationToken);
        return NoContent();
    }

    private int RequireAdminId()
        => _current.UserId
           ?? throw new InvalidOperationException("Admin user id is required.");
}
