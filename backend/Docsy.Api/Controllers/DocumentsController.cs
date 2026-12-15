using Docsy.Api.DTOs;
using Docsy.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Docsy.Api.Controllers;

[ApiController]
[Route("api/documents")]
public sealed class DocumentsController(DocumentService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<DocumentDto>>> List(
        [FromQuery] string view,
        [FromQuery] string? search) =>
        Ok(await service.ListAsync(CurrentUserId, view, search));

    [HttpPost]
    public async Task<ActionResult<DocumentDto>> Create([FromBody] CreateDocumentRequest request)
    {
        var document = await service.CreateAsync(CurrentUserId, request);
        return CreatedAtAction(nameof(Get), new { id = document.Id }, document);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DocumentDto>> Get(int id) =>
        Ok(await service.GetAsync(CurrentUserId, id));

    [HttpPut("{id:int}")]
    public async Task<ActionResult<DocumentDto>> Update(int id, [FromBody] UpdateDocumentRequest request) =>
        Ok(await service.UpdateAsync(CurrentUserId, id, request, HttpContext));

    [HttpPost("import")]
    [RequestSizeLimit(1_100_000)]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<ImportDocumentDto>> Import([FromForm] IFormFile? file) =>
        Ok(await service.ImportAsync(file));

    private int CurrentUserId => (int)HttpContext.Items["DemoUserId"]!;
}
