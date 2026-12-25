// Maps a request address to a file inside the build folder. URLs always use "/", file paths use the separator of the system,
// so the home page is recognised before the path is converted. "P" is passed in so that Windows rules can be tested anywhere.
import path from "node:path";
export function resolveFile(out, url, P = path) {
  const name = decodeURIComponent(new URL(url, "http://x").pathname), f = P.resolve(out, "." + (name.endsWith("/") ? name + "index.html" : name));
  return f.startsWith(P.resolve(out) + P.sep) ? f : null;
}
