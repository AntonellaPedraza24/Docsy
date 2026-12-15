using Docsy.Api.Data;
using Docsy.Api.Middleware;
using Docsy.Api.Services;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var connectionString = builder.Configuration.GetConnectionString("Docsy")
    ?? throw new InvalidOperationException("The Docsy connection string is not configured.");
var sqliteConnection = new SqliteConnectionStringBuilder(connectionString);
if (sqliteConnection.DataSource != ":memory:" && !Path.IsPathRooted(sqliteConnection.DataSource))
    sqliteConnection.DataSource = Path.Combine(builder.Environment.ContentRootPath, sqliteConnection.DataSource);
var corsOrigins = builder.Configuration["CORS_ALLOWED_ORIGINS"];
var allowedOrigins = string.IsNullOrWhiteSpace(corsOrigins)
    ? builder.Configuration.GetSection("AllowedOrigins").Get<string[]>() ?? ["http://localhost:5173"]
    : corsOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();
builder.Services.AddDbContext<DocsyDbContext>(options =>
    options.UseSqlite(sqliteConnection.ToString()));
builder.Services.AddScoped<DocumentService>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()));

var app = builder.Build();

app.UseMiddleware<ProblemDetailsMiddleware>();
app.UseRouting();
app.UseCors();
app.UseMiddleware<DemoUserMiddleware>();
app.MapControllers();
app.MapHealthChecks("/health");

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<DocsyDbContext>();
    var directory = Path.GetDirectoryName(db.Database.GetDbConnection().DataSource);
    if (!string.IsNullOrWhiteSpace(directory))
        Directory.CreateDirectory(directory);

    await db.Database.EnsureCreatedAsync();
    await SeedData.InitializeAsync(db);
}

app.Run();

public partial class Program;
