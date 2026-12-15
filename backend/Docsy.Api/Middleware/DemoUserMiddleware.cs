using Docsy.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Docsy.Api.Middleware;

public sealed class DemoUserMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, DocsyDbContext db)
    {
        if (HttpMethods.IsGet(context.Request.Method) &&
            (context.Request.Path.Equals("/api/demo-users", StringComparison.OrdinalIgnoreCase) ||
             context.Request.Path.Equals("/health", StringComparison.OrdinalIgnoreCase)))
        {
            await next(context);
            return;
        }

        if (!int.TryParse(context.Request.Headers["X-Demo-User-Id"], out var userId) || userId < 1 ||
            !await db.Users.AnyAsync(user => user.Id == userId))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            context.Response.ContentType = "application/problem+json";
            await context.Response.WriteAsJsonAsync(new Microsoft.AspNetCore.Mvc.ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Identidad demo requerida",
                Detail = "Seleccioná un usuario demo para continuar."
            });
            return;
        }

        context.Items["DemoUserId"] = userId;
        await next(context);
    }
}
