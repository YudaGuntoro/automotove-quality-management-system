using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Nusakarya.AQMS.Domain;

namespace Nusakarya.AQMS.API.Controllers;

[Authorize]
[Route("api/modules")]
public sealed class ModulesController : ApiControllerBase
{
    [HttpGet]
    public ActionResult Get() => OkData(OperationalModuleCatalog.All);
}
