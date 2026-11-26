/**
 * Stub decision server for tests: GET <url>/models lists "stub-model" as vllm-sr does (`models[].name`),
 * as vLLM, llama.cpp and LM Studio do (`data[].id`), or not at all (404); POST <url>/systemone answers with
 * `answer(body)` after 20 ms, so concurrent requests overlap. Records each POST and the most requests in flight.
 */
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export type Reply = { status?: number; json?: any };

export interface Stub {
  url: string;
  requests: { body: any; headers: Record<string, any> }[];
  maxInFlight: number;
  close(): Promise<void>;
}

export type Listing = "vllm-sr" | "openai" | "none";

export async function startStub(answer: (body: any) => Reply, listing: Listing = "vllm-sr"): Promise<Stub> {
  let inFlight = 0;
  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const send = (status: number, json: any) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(json));
    };
    if (req.method === "GET" && req.url === "/v1/models") {
      if (listing === "vllm-sr") return send(200, { models: [{ name: "stub-model", version: "5.0" }] });
      if (listing === "openai") return send(200, { object: "list", data: [{ id: "other-model", object: "model" }, { id: "stub-model", object: "model" }] });
    }
    if (req.method !== "POST" || req.url !== "/v1/systemone") return send(404, { error: `Unexpected endpoint or method. (${req.method} ${req.url})` });
    const body = JSON.parse(raw);
    stub.requests.push({ body, headers: req.headers });
    stub.maxInFlight = Math.max(stub.maxInFlight, ++inFlight);
    await new Promise((r) => setTimeout(r, 20));
    inFlight--;
    const r = answer(body);
    send(r.status ?? 200, r.json ?? {});
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  const stub: Stub = {
    url: `http://127.0.0.1:${port}/v1`, // base_url
    requests: [],
    maxInFlight: 0,
    close: () => new Promise((r) => server.close(() => r())),
  };
  return stub;
}

/** Answers every question of a request: yes/no with p = 0.95, choice with its first option. */
export function answerAll(body: any): Reply {
  const answers = Object.fromEntries(
    Object.entries<any>(body.questions).map(([k, q]) => {
      if (q.type === "noul") return [k, { type: "noul", noul: 0.95 }];
      const c = Object.keys(q.criteria)[0];
      return [k, { type: "choice", choice: c, probabilities: { [c]: 1 } }];
    }),
  );
  return { json: { answers, model: body.model } };
}
