import type { ChatBindings } from "../../cloudflare/bindings.d.ts";
import { chat } from "../../cloudflare/chat.ts";

// Pages exposes this function only at /api/chat. No gameplay endpoints.
export const onRequest = ({
	request,
	env,
}: {
	request: Request;
	env: Partial<ChatBindings> & Omit<Parameters<typeof chat>[1], "AI_BUDGET">;
}) => chat(request, env);
