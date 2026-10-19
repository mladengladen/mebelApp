namespace Mebel.Application.Common.Exceptions;

public sealed class BusinessException : ApplicationExceptionBase
{
    public BusinessException(string code, string message, int statusCode = 400, object? @params = null)
        : base(code, message, statusCode)
    {
        Params = @params;
    }
}
