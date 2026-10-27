namespace Mebel.Application.Common.Exceptions;

public sealed class NotFoundException : ApplicationExceptionBase
{
    public NotFoundException(string code = "NotFound", string message = "Resource not found.")
        : base(code, message, 404)
    {
    }
}
