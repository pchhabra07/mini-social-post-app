/** A request error whose message is safe to return to the client. */
export class InputError extends Error {
  /** Associate a client-facing message with an HTTP error status. */
  constructor(message, status = 400) {
    super(message);
    this.name = 'InputError';
    this.status = status;
  }
}
