// Modeled on Mellos Coding boundary-parsing/server-config/Token.h:
// ApiSecret holds a BYOK credential strictly in a private field in memory, exposes no general
// text accessor, and redacts itself across toString, toJSON, coercion, and Node util.inspect.
const ConstructToken = Symbol('ApiSecret.Construct');
const REDACTED_TEXT = '[REDACTED_API_SECRET]';

export class ApiSecret {
  #secret;

  constructor(token, secret) {
    if (token !== ConstructToken) {
      throw new TypeError('ApiSecret can only be constructed via ApiSecret.parse()');
    }
    this.#secret = secret;
    Object.freeze(this);
  }

  static parse(raw) {
    if (typeof raw !== 'string') {
      return Object.freeze({ ok: false, error: 'ApiSecretNotString' });
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return Object.freeze({ ok: false, error: 'EmptyApiSecret' });
    }
    if (trimmed.length < 6 || trimmed.length > 512) {
      return Object.freeze({ ok: false, error: 'ApiSecretLengthOutOfBounds' });
    }
    for (let i = 0; i < trimmed.length; i += 1) {
      const code = trimmed.charCodeAt(i);
      if (code <= 0x20 || code >= 0x7f) {
        return Object.freeze({ ok: false, error: 'ApiSecretIllegalCharacters' });
      }
    }
    return Object.freeze({
      ok: true,
      value: new ApiSecret(ConstructToken, trimmed),
    });
  }

  // Produces an HTTP header map right at the outbound fetch boundary without exposing the raw text.
  buildJsonRequestHeaders() {
    return Object.freeze({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.#secret}`,
    });
  }

  statusBadge() {
    return `MEMORY-ONLY KEY (${this.#secret.length} chars)`;
  }

  toString() {
    return REDACTED_TEXT;
  }

  toJSON() {
    return REDACTED_TEXT;
  }

  valueOf() {
    return REDACTED_TEXT;
  }

  [Symbol.toPrimitive]() {
    return REDACTED_TEXT;
  }

  [Symbol.for('nodejs.util.inspect.custom')]() {
    return REDACTED_TEXT;
  }
}

export class EndpointUrl {
  #url;

  constructor(token, normalizedUrl) {
    if (token !== ConstructToken) {
      throw new TypeError('EndpointUrl can only be constructed via EndpointUrl.parse()');
    }
    this.#url = normalizedUrl;
    Object.freeze(this);
  }

  static parse(raw) {
    if (typeof raw !== 'string') {
      return Object.freeze({ ok: false, error: 'EndpointNotString' });
    }
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (trimmed.length === 0) {
      return Object.freeze({ ok: false, error: 'EmptyEndpointUrl' });
    }
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      return Object.freeze({ ok: false, error: 'MalformedEndpointUrl' });
    }

    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');

    if (!isHttps && !isLocalHttp) {
      return Object.freeze({ ok: false, error: 'InsecureEndpointProtocol' });
    }

    const base = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    const completionsUrl = base.endsWith('/chat/completions')
      ? base
      : `${base}/chat/completions`;

    return Object.freeze({
      ok: true,
      value: new EndpointUrl(ConstructToken, completionsUrl),
    });
  }

  getChatCompletionsUrl() {
    return this.#url;
  }
}
