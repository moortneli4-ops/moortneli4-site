"use strict";

// Adapt Netlify's Request/Response API to the existing validation and rate limits.
module.exports = function endpoint(handler) {
  return async (req, context) => {
    const result = await handler({
      httpMethod: req.method,
      headers: { ...Object.fromEntries(req.headers), "x-nf-client-connection-ip": context.ip },
      queryStringParameters: Object.fromEntries(new URL(req.url).searchParams),
      body: await req.text()
    });
    return new Response(result.statusCode === 204 ? null : result.body, {
      status: result.statusCode, headers: result.headers
    });
  };
};
