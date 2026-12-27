/** Forward rejected controller promises to the Express 4 error handler. */
export function asyncHandler(controller) {
  /** Invoke the controller for this request and pass failures down the middleware chain. */
  return function handleRequest(req, res, next) {
    return controller(req, res).catch(next);
  };
}
