using Mebel.Application.Features.Settlements;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Mebel.Api.Controllers.Shop;

[ApiController]
[Route("api/settlements")]
public sealed class SettlementsController : ControllerBase
{
    private readonly ISettlementsQueryService _settlements;

    public SettlementsController(ISettlementsQueryService settlements) => _settlements = settlements;

    [HttpGet]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IReadOnlyList<SettlementListItem>), StatusCodes.Status200OK)]
    public async Task<ActionResult<IReadOnlyList<SettlementListItem>>> List(CancellationToken cancellationToken)
        => Ok(await _settlements.ListActiveAsync(cancellationToken));
}
