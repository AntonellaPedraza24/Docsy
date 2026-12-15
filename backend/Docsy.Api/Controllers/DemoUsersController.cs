using Docsy.Api.DTOs;
using Docsy.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Docsy.Api.Controllers;

[ApiController]
[Route("api/demo-users")]
public sealed class DemoUsersController(DocumentService service) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<List<DemoUserDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<List<DemoUserDto>>> Get() =>
        Ok(await service.GetDemoUsersAsync());
}
