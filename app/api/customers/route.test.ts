import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { GET, POST } from "./route";

// These inputs are rejected before any Supabase call, so no client is needed.
function get(search: string) {
  return GET(new NextRequest(`http://localhost/api/customers${search}`));
}

function post(body: unknown) {
  return POST(
    new NextRequest("http://localhost/api/customers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

const validCustomer = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  plan: "Growth",
};

describe("GET /api/customers 400 cases", () => {
  it("rejects an unknown plan", async () => {
    const res = await get("?plan=Gold");
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /plan/);
  });

  it("rejects a plan in the wrong case", async () => {
    const res = await get("?plan=enterprise");
    assert.equal(res.status, 400);
  });

  it("rejects active=TRUE", async () => {
    const res = await get("?active=TRUE");
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /active/);
  });

  it("rejects active=yes", async () => {
    const res = await get("?active=yes");
    assert.equal(res.status, 400);
  });
});

describe("POST /api/customers 400 cases", () => {
  it("rejects an email without @", async () => {
    const res = await post({ ...validCustomer, email: "ada.example.com" });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /email/);
  });

  it("rejects an email without a domain dot", async () => {
    const res = await post({ ...validCustomer, email: "ada@example" });
    assert.equal(res.status, 400);
  });

  it("rejects spent as a non-numeric string", async () => {
    const res = await post({ ...validCustomer, spent: "abc" });
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, /spent/);
  });

  it("rejects negative spent", async () => {
    const res = await post({ ...validCustomer, spent: -1 });
    assert.equal(res.status, 400);
  });

  it("rejects NaN spent sent as a string", async () => {
    const res = await post({ ...validCustomer, spent: "NaN" });
    assert.equal(res.status, 400);
  });

  it("rejects an empty spent string", async () => {
    const res = await post({ ...validCustomer, spent: "" });
    assert.equal(res.status, 400);
  });

  it("rejects invalid JSON", async () => {
    const res = await post("{not json");
    assert.equal(res.status, 400);
  });
});
