using Docsy.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Docsy.Api.Middleware;

public sealed class ProblemDetailsMiddleware(
    RequestDelegate next,
    ILogger<ProblemDetailsMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (ApiException exception)
        {
            var problem = new ProblemDetails
            {
                Status = exception.StatusCode,
                Title = exception.Title,
                Detail = exception.Message,
                Instance = context.Request.Path
            };
            if (exception.StatusCode == StatusCodes.Status409Conflict)
                problem.Extensions["currentVersion"] = context.Items["CurrentVersion"];

            context.Response.StatusCode = exception.StatusCode;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(problem);
        }
        catch (Exception exception)
        {
            logger.LogError(exception, "Unhandled error while processing {Path}", context.Request.Path);
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Error interno",
                Detail = "Ocurrió un error inesperado. Intentá nuevamente.",
                Instance = context.Request.Path
            });
        }
    }
}
