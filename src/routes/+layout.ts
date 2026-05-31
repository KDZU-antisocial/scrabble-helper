// Prerender the entire app as static files for hosting on Cloudflare Pages,
// an R2 bucket fronted by a Worker, or any static-file host.
export const prerender = true;
// We're producing a true SPA with a single route, so no SSR needed.
export const ssr = false;
