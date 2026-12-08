export function createSession({ call, $, getState, setState, start, beforeLogout = () => {} }) {
    async function masuk() {
        if (getState().loginSedang) {
            return;
        }

        setState({ loginSedang: true });
        const button = $('#login .login-submit');
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        $('#err').textContent = '';

        try {
            const result = await call('login', $('#u').value.trim(), $('#p').value);
            setState({ me: result.user });
            localStorage.setItem('tokoku_me', JSON.stringify(result.user));
            await start({ transisiWelcome: true });
        } catch (error) {
            $('#err').textContent = error.message;
        } finally {
            setState({ loginSedang: false });
            button.disabled = false;
            button.removeAttribute('aria-busy');
        }
    }

    function paksaKeluar() {
        localStorage.removeItem('tokoku_sid');
        localStorage.removeItem('tokoku_me');
        setState({ sid: '', me: null });
        $('#app').classList.add('hidden');
        $('#login').classList.remove('hidden');
    }

    async function keluar() {
        try {
            await call('logout');
        } catch (error) {
            // Local logout must still complete when the server session has expired.
        }

        try {
            await beforeLogout();
        } catch (error) {
            console.error('Transisi keluar gagal; sesi tetap ditutup.', error);
        } finally {
            paksaKeluar();
        }
    }

    return { masuk, paksaKeluar, keluar };
}
