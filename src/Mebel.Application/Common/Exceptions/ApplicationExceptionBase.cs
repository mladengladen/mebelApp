namespace Mebel.Application.Common.Exceptions;

public abstract class ApplicationExceptionBase : Exception
{
    protected ApplicationExceptionBase(string code, string message) : base(message)
    {
        Code = code;
    }

    public string Code { get; }
    public object? Params { get; init; }
}
