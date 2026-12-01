export function createRpcClient({ onSessionExpired }) {
    function xsrf() {
        const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : '';
    }

    async function call(fn, ...args) {
        if (!xsrf()) {
            await fetch('api/csrf', { credentials: 'same-origin' });
        }

        const response = await fetch('api/rpc/' + encodeURIComponent(fn), {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-XSRF-TOKEN': xsrf(),
            },
            body: JSON.stringify({ args }),
        });

        let data = {};
        try {
            data = await response.json();
        } catch (error) {
            // Keep the server's generic error when the response is not JSON.
        }

        if (!response.ok) {
            throw new Error(data.message || 'Terjadi kesalahan. Coba lagi.');
        }

        return data.result;
    }

    async function api(fn, ...args) {
        try {
            return await call(fn, ...args);
        } catch (error) {
            if (/Sesi habis/.test(error.message)) {
                onSessionExpired(error.message);
            }

            throw error;
        }
    }

    return { call, api };
}
