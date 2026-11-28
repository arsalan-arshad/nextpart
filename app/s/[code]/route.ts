// Short links resolve to a published series in M2. Until then every code is a 404.
export function GET() {
  return new Response("Not found", { status: 404 });
}
