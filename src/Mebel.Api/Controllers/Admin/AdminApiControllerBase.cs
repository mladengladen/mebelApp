using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Mebel.Application.Common.Constants;

namespace Mebel.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = Roles.Admin)]
[Route("api/admin/[controller]")]
public abstract class AdminApiControllerBase : ControllerBase
{
}
