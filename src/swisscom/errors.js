// -----------------------------------------------------------------------------
// The errors of the Internet-Box client, sorted into a few kinds the rest of
// the code (and the user) can act on. A message never carries the password,
// the context id nor a cookie: the client builds it from an HTTP status, an
// error code of the box or a socket code.
// -----------------------------------------------------------------------------

export const ERROR_KINDS = Object.freeze({
  // Nothing answers at this address (refused, timeout, no route).
  UNREACHABLE: 'unreachable',
  // Something answers, but not the web services of an Internet-Box.
  NOT_BOX: 'not_box',
  // The box refused the password (or needs one for this request).
  AUTH: 'auth',
  // Too many wrong passwords: the box refuses any login for a while.
  LOCKED: 'locked',
  // The box refused a request, or answered something unexpected.
  PROTOCOL: 'protocol',
});

export class BoxError extends Error {
  /**
   * @param {string} kind one of ERROR_KINDS
   * @param {string} message safe to log
   * @param {object} [extra] { code, retryAfterSeconds, afterPassword }
   */
  constructor(
    kind,
    message,
    { code = null, retryAfterSeconds = null, afterPassword = false } = {},
  ) {
    super(message);
    this.name = 'BoxError';
    this.kind = kind;
    // The socket code (ECONNRESET…), when the network failed.
    this.code = code;
    // The lock delay announced by the box (errors[0].waittime), in seconds.
    this.retryAfterSeconds = retryAfterSeconds;
    // The password was sent before the failure: do not send it again at once.
    this.afterPassword = afterPassword;
  }
}

// Node error codes of a peer that does not answer (or no longer does).
const UNREACHABLE_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EHOSTDOWN',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EPIPE',
  'ECONNABORTED',
]);

/**
 * Turn a socket error into a BoxError.
 * @param {Error & { code?: string }} err
 * @param {string} where e.g. "POST /ws DeviceInfo:get"
 */
export function networkError(err, where) {
  if (err instanceof BoxError) {
    return err;
  }
  const code = err?.code ?? '';
  if (UNREACHABLE_CODES.has(code)) {
    return new BoxError(ERROR_KINDS.UNREACHABLE, `${where}: no answer (${code})`, { code });
  }
  if (/^HPE_/.test(code) || /^ERR_SSL|^EPROTO$/.test(code)) {
    return new BoxError(ERROR_KINDS.NOT_BOX, `${where}: not an HTTP answer (${code})`, {
      code,
    });
  }
  return new BoxError(
    ERROR_KINDS.UNREACHABLE,
    `${where}: ${code || err?.message || 'connection failed'}`,
    { code: code || null },
  );
}
