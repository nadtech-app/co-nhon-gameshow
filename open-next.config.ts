import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Chưa bật incremental cache (R2/KV): mọi trang đều động, đọc thẳng D1.
export default defineCloudflareConfig({});
