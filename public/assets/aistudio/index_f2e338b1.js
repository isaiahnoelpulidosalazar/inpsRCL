const ROUTES = {
    "/apps/cashmap": "inpsstudio-cashmap.vercel.app",
    "/apps/local-otp": "inpsstudio-local-otp.vercel.app",
    "/apps/resume-builder": "inpsstudio-resume-builder.vercel.app",
    "/apps/msp": "inpsstudio-msp.vercel.app",
    "/apps/hello": "inpsstudio-hello.vercel.app",
    "/apps/csacr": "inpsstudio-csacr.vercel.app",
    "/apps/inpsrcl": "inpsrcl.vercel.app",
    "/apps/inpsrcl-docs": "inpsrcl-docs.vercel.app",
};

export default {
    async fetch(request) {
        const url = new URL(request.url);

        const match = Object.entries(ROUTES).find(
            ([prefix]) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
        );

        if (!match){
            return fetch(request);
        }

        const [prefix, targetHost] = match;

        url.pathname = url.pathname.slice(prefix.length) || "/";
        url.host = targetHost;
        url.protocol = "https:";

        const headers = new Headers(request.headers);
        headers.set("Host", targetHost);

        return fetch(url, {
            headers,
            method: request.method,
            body: request.body,
            redirect: request.redirect,
        });
    },
};