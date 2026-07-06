const operatorPaths = new Set([
  "/",
  "/operations/in-process-inspection",
  "/operations/final-inspection",
  "/operations/traceability",
  "/operations/maintenance",
  "/operations/training",
]);

const auditorPaths = new Set([
  "/", "/documents", "/audits", "/operations/layered-audit",
  "/operations/nonconformance", "/operations/capa-8d", "/operations/customer-complaint",
  "/operations/supplier-quality", "/operations/apqp", "/operations/ppap", "/operations/fmea",
  "/operations/control-plan", "/operations/msa", "/operations/spc",
]);

export function normalizePathname(pathname?: string | null) {
  const path = (pathname || "/").split("?")[0];
  return path !== "/" ? path.replace(/\/+$/, "") : path;
}

export function canAccessPathForRole(role: string | null | undefined, pathname?: string | null) {
  const path = normalizePathname(pathname);
  if (path === "/system-administration") return role === "ADMIN";
  if (role === "OPERATOR") return operatorPaths.has(path);
  if (role === "MAINTENANCE") return path === "/" || path === "/operations/maintenance" || path === "/operations/calibration";
  if (role === "EHS") return path === "/" || path === "/operations/ehs" || path === "/documents";
  if (role === "AUDITOR") return auditorPaths.has(path) || path.startsWith("/documents/");
  if (role === "VIEWER") return path === "/" || path === "/documents" || path.startsWith("/documents/");
  return true;
}
