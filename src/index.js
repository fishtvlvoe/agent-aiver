import { handleWebhook } from "./webhook.js";

// 舊後台 API 已下線，後台改由共用底座提供
const RETIRED_BODY = { error: "舊後台已下線，請改用新後台" };

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const m = path.match(/^\/webhook\/([^/]+)$/);
    if (request.method === "POST" && m) {
      return handleWebhook(request, env, decodeURIComponent(m[1]), ctx);
    }
    if (path.startsWith("/api/")) {
      return Response.json(RETIRED_BODY, { status: 410 });
    }
    return new Response("line-ai-saas ok", { status: 200 });
  },
};
