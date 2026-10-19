using FluentValidation;
using Mebel.Application.Common.Interfaces;
using Mebel.Application.Features.Catalog.Admin;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Mebel.Api.Controllers.Admin;

public sealed class TranslateController : AdminApiControllerBase
{
    private readonly ITranslationService _translation;
    private readonly IValidator<TranslateRequest> _validator;

    public TranslateController(ITranslationService translation, IValidator<TranslateRequest> validator)
    {
        _translation = translation;
        _validator = validator;
    }

    [HttpPost]
    [EnableRateLimiting("translate")]
    [ProducesResponseType(typeof(TranslateResponse), StatusCodes.Status200OK)]
    public async Task<ActionResult<TranslateResponse>> Translate(
        [FromBody] TranslateRequest request,
        CancellationToken cancellationToken)
    {
        await _validator.ValidateAndThrowAsync(request, cancellationToken);
        var text = await _translation.TranslateMkToEnAsync(request.Text.Trim(), cancellationToken);
        return Ok(new TranslateResponse(text, Available: text is not null));
    }
}
