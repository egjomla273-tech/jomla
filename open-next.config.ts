// OpenNext Cloudflare adapter configuration.
// No incremental cache is configured: the storefront reads live D1 data on
// every request, so page-level caching is intentionally left to the defaults.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
