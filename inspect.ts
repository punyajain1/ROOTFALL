import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { service } from "./quest.ts";
import { domainNpc, domainTools, type ServiceDomain } from "./mcp_services.ts";
import { fresh } from "./world.ts";

const arg = (process.argv[2] || "village") as ServiceDomain;
const npc = Object.hasOwn(domainTools, arg) ? domainNpc(arg) : 0;
await service(fresh(), npc).connect(new StdioServerTransport());
