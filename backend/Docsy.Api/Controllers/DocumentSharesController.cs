using Docsy.Api.DTOs;
using Docsy.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace Docsy.Api.Controllers;

[ApiController]
[Route("api/documents/{documentId:int}/shares")]
public sealed class DocumentSharesController(DocumentService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<DocumentShareDto>>> List(int documentId) =>
        Ok(await service.GetSharesAsync(CurrentUserId, documentId));

    [HttpPut]
    public async Task<ActionResult<DocumentShareDto>> Share(
        int documentId,
        [FromBody] ShareDocumentRequest request) =>
        Ok(await service.ShareAsync(CurrentUserId, documentId, request));

    [HttpDelete("{userId:int}")]
    public async Task<IActionResult> Revoke(int documentId, int userId)
    {
        await service.RevokeShareAsync(CurrentUserId, documentId, userId);
        return NoContent();
    }

    private int CurrentUserId => (int)HttpContext.Items["DemoUserId"]!;
}
