using Microsoft.AspNetCore.Mvc;

namespace Nusakarya.AQMS.API.Controllers;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected ActionResult OkData<T>(T data, string message = "Success") =>
        Ok(new { success = true, message, data });
}
