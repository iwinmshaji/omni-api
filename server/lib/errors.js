export function httpError(status, message, code = undefined, details = undefined) {
  const err = new Error(message);
  err.status = status;
  if (code) err.code = code;
  if (details) err.details = details;
  return err;
}
