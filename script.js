document.getElementById('telegramButton').onclick = function() {
    window.location.href = 'https://t.me/vpnclientpro3';
};

document.getElementById('projectsButton').onclick = function() {
    window.location.href = 'https://t.me/vpnclientpro3';
};

document.getElementById('adButton').onclick = function() {
    window.location.href = 'https://t.me/vpnclientpro3';
};

document.getElementById('promoButton').onclick = function() {
    window.location.href = 'https://t.me/vpnclientpro3';
};

document.getElementById('keepaliveInput')?.addEventListener('input', () => generateConfig());
let currentSession = null;
let serversList = [];
let timerInterval = null;
let serversByCountryCache = {};

document.addEventListener('DOMContentLoaded', () => {
    checkCachedSession();
    initToggles();
    initClientToggle();
});

document.getElementById('serverSelect')?.addEventListener('change', () => {
    if (!document.getElementById('step3').classList.contains('hidden')) {
        generateConfig();
    }
});

function checkCachedSession() {
    const cachedSession = localStorage.getItem('protonSession');
    const expires = localStorage.getItem('protonSessionExpires');
    if (cachedSession && expires) {
        const now = new Date().getTime();
        if (now < parseInt(expires)) {
            try {
                currentSession = JSON.parse(cachedSession);
            } catch (e) {
                currentSession = cachedSession;
            }

            startTimer(parseInt(expires));

            fetchAndRenderServers(currentSession).then(() => {
                showAlert('سشن بازیابی شد. سرورها بارگذاری شدند!');
            }).catch(err => {
                showAlert('خطا در بارگذاری سرورها: ' + err.message, true);
                clearSession();
            });
        } else {
            clearSession();
        }
    }
}

function showAlert(msg, isError = false) {
    const box = document.getElementById('alertBox');
    box.textContent = msg;
    box.className = `mb-4 p-4 rounded text-sm font-semibold block ${isError ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`;
    setTimeout(() => { box.classList.add('hidden'); }, 5000);
}

async function apiRequest(endpoint, body = null) {
    const baseUrl = 'https://warp-api.cfd';
    const headers = { 'Content-Type': 'application/json' };
    const options = {
        method: 'POST',
        headers: headers
    };
    if (body !== null) options.body = JSON.stringify(body);

    const res = await fetch(`${baseUrl}${endpoint}`, options);
    const data = await res.json();

    if (!data.ok) {
        const errorMessage = data.error || 'خطای ناشناخته رخ داد';
        const lowerError = errorMessage.toLowerCase();
        if (lowerError.includes('token') || lowerError.includes('session') || res.status === 401 || res.status === 403) {
            if (typeof clearSession === 'function') {
                clearSession();
            }
            throw new Error('سشن منقضی شده یا نامعتبر است. لطفاً دوباره متصل شوید.');
        }
        throw new Error(errorMessage);
    }

    return data;
}

function startTimer(expirationTime) {
    const btn = document.getElementById('btnConnect');
    const timerContainer = document.getElementById('timerContainer');
    const timerText = document.getElementById('timerText');
    btn.style.display = 'none';
    timerContainer.classList.remove('hidden');
    timerContainer.classList.add('flex');

    if (timerInterval) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        const now = new Date().getTime();
        const distance = expirationTime - now;

        if (distance <= 0) {
            clearInterval(timerInterval);
            clearSession();
            showAlert('زمان سشن به پایان رسید. لطفاً دوباره متصل شوید.', true);
            return;
        }

        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((distance % (1000 * 60)) / 1000);

        timerText.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }, 1000);
}

async function fetchAndRenderServers(session) {
    const serversData = await apiRequest('/api/proton/servers', { session: session });
    serversList = serversData.servers;

    serversByCountryCache = serversList.reduce((acc, srv) => {
        const country = srv.exitCountry || 'نامشخص';
        if (!acc[country]) acc[country] = [];
        acc[country].push(srv);
        return acc;
    }, {});

    const countryCount = Object.keys(serversByCountryCache).length;
    const totalCount = serversList.length;

    const btnCountry = document.getElementById('btnDwnlCountry');
    const btnAll = document.getElementById('btnDwnlAll');

    if (btnCountry) btnCountry.textContent = `دانلود .conf هر کشور (${countryCount})`;
    if (btnAll) btnAll.textContent = `دانلود همه فایل‌های .conf (${totalCount})`;

    renderFilterButtons(Object.keys(serversByCountryCache).sort());
    renderServersList('all');

    document.getElementById('step2').classList.remove('hidden');
}

function renderFilterButtons(countries) {
    const container = document.getElementById('filterContainer');
    container.innerHTML = '';

    const filterOptions = ['all', ...countries];

    filterOptions.forEach((country) => {
        const isAll = country === 'all';

        const label = document.createElement('label');
        label.className = isAll ? 'filter-option active' : 'filter-option';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'countryFilter';
        radio.value = country;
        radio.className = 'hidden';
        radio.checked = isAll;

        radio.onchange = () => {
            renderServersList(country);
            container.querySelectorAll('.filter-option').forEach(l => {
                l.classList.remove('active');
            });
            label.classList.add('active');
        };

        const text = isAll ? '🌍 همه' : `${getFlagEmoji(country)} ${country}`;

        label.appendChild(radio);
        label.appendChild(document.createTextNode(text));
        container.appendChild(label);
    });
}

function renderServersList(countryFilter) {
    const select = document.getElementById('serverSelect');
    select.innerHTML = '';

    const countriesToShow = (countryFilter === 'all')
        ? Object.keys(serversByCountryCache).sort()
        : [countryFilter];

    countriesToShow.forEach(country => {
        const optgroup = document.createElement('optgroup');
        const flag = getFlagEmoji(country);
        optgroup.label = flag ? `${flag} ${country}` : country;

        const servers = serversByCountryCache[country];
        servers.sort((a, b) => a.load - b.load || a.name.localeCompare(b.name));

        servers.forEach(srv => {
            const option = document.createElement('option');
            option.value = srv.id;
            const cleanName = srv.name.replace('-FREE#', '_');
            const loadSymbol = getLoadSymbol(srv.load);

            option.dataset.name = cleanName;
            option.textContent = `${loadSymbol} ${cleanName} (${srv.city}) [${srv.load}%]`;
            optgroup.appendChild(option);
        });

        select.appendChild(optgroup);
    });

    if (!document.getElementById('step3').classList.contains('hidden')) {
        generateConfig();
    }
}

async function connectProxy() {
    const btn = document.getElementById('btnConnect');
    btn.textContent = 'در حال اتصال...';
    btn.disabled = true;

    try {
        const sessionData = await apiRequest('/api/proton/session', {});
        currentSession = sessionData.session;
        const expires = new Date().getTime() + 24 * 60 * 60 * 1000;
        localStorage.setItem('protonSession', JSON.stringify(currentSession));
        localStorage.setItem('protonSessionExpires', expires.toString());
        startTimer(expires);
        await fetchAndRenderServers(currentSession);
        showAlert('اتصال با موفقیت انجام شد. سرورها بارگذاری شدند!');
    } catch (error) {
        showAlert(error.message, true);
        console.error(error);
        btn.style.display = 'block';
    } finally {
        btn.textContent = 'اتصال و دریافت لیست سرورها';
        btn.disabled = false;
    }
}

async function getOrGeneratePrivateKey() {
    let wgPrivKeyBase64 = localStorage.getItem('wgPrivateKey');
    let cachedCert = localStorage.getItem('protonCertData');

    if (wgPrivKeyBase64 && cachedCert) {
        return wgPrivKeyBase64;
    }

    const seed = nacl.randomBytes(32);
    const edKeyPair = nacl.sign.keyPair.fromSeed(seed);
    const edPubKeyBase64 = nacl.util.encodeBase64(edKeyPair.publicKey);
    const pemPublicKey = `-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA${edPubKeyBase64}\n-----END PUBLIC KEY-----\n`;

    const hash = nacl.hash(seed);
    const wgPrivKey = new Uint8Array(32);
    for (let i = 0; i < 32; i++) wgPrivKey[i] = hash[i];
    wgPrivKey[0] &= 248;
    wgPrivKey[31] &= 127;
    wgPrivKey[31] |= 64;

    wgPrivKeyBase64 = nacl.util.encodeBase64(wgPrivKey);

    const certData = await apiRequest('/api/proton/certificate', {
        session: currentSession,
        clientPublicKey: pemPublicKey,
        persistent: true
    });

    localStorage.setItem('wgPrivateKey', wgPrivKeyBase64);
    localStorage.setItem('protonCertData', JSON.stringify(certData));

    return wgPrivKeyBase64;
}

function buildConfigString(server, wgPrivKeyBase64) {
    const selectedPort = document.querySelector('input[name="wgPort"]:checked')?.value || '51820';
    const isClash = document.getElementById('clash')?.checked;
    const isXray = document.getElementById('xray')?.checked;
    const mtuInput = document.getElementById('mtu');
    const mtuVal = mtuInput?.value.trim() || mtuInput?.placeholder || '1420';

    // --- AWG 1.0 ---
    const isAwg1 = document.getElementById('switchOption1')?.checked;
    let jc = '', jmin = '', jmax = '';
    let interfaceOptions = '';

    if (isAwg1) {
        jc = '3'; jmin = '1'; jmax = '3';

        if (document.getElementById('junk2')?.checked) {
            jc = '30'; jmin = '10'; jmax = '30';
        } else if (document.getElementById('junk3')?.checked) {
            const jcInput = document.getElementById('jc1');
            const jminInput = document.getElementById('jmin1');
            const jmaxInput = document.getElementById('jmax1');

            jc = jcInput?.value.trim() || jcInput?.placeholder || '128';
            jmin = jminInput?.value.trim() || jminInput?.placeholder || '1279';
            jmax = jmaxInput?.value.trim() || jmaxInput?.placeholder || '1280';
        }

        interfaceOptions += `\nS1 = 0\nS2 = 0\nS3 = 0\nS4 = 0\nJc = ${jc}\nJmin = ${jmin}\nJmax = ${jmax}\nH1 = 1\nH2 = 2\nH3 = 3\nH4 = 4`;
    }

    // --- AWG 2.0 ---
    const isAwg2 = document.getElementById('switchOption2')?.checked;
    let i1Val = '';
    if (isAwg2) {
        const isAwg = document.getElementById('awg')?.checked || isClash || isXray;
        const isWiresock = document.getElementById('wiresock')?.checked;

        if (isAwg) {
            const i1Input = document.getElementById('i1');
            i1Val = i1Input?.value.trim() || '<b 0xce000000010897a297ecc34cd6dd000044d0ec2e2e1ea2991f467ace4222129b5a098823784694b4897b9986ae0b7280135fa85e196d9ad980b150122129ce2a9379531b0fd3e871ca5fdb883c369832f730e272d7b8b74f393f9f0fa43f11e510ecb2219a52984410c204cf875585340c62238e14ad04dff382f2c200e0ee22fe743b9c6b8b043121c5710ec289f471c91ee414fca8b8be8419ae8ce7ffc53837f6ade262891895f3f4cecd31bc93ac5599e18e4f01b472362b8056c3172b513051f8322d1062997ef4a383b01706598d08d48c221d30e74c7ce000cdad36b706b1bf9b0607c32ec4b3203a4ee21ab64df336212b9758280803fcab14933b0e7ee1e04a7becce3e2633f4852585c567894a5f9efe9706a151b615856647e8b7dba69ab357b3982f554549bef9256111b2d67afde0b496f16962d4957ff654232aa9e845b61463908309cfd9de0a6abf5f425f577d7e5f6440652aa8da5f73588e82e9470f3b21b27b28c649506ae1a7f5f15b876f56abc4615f49911549b9bb39dd804fde182bd2dcec0c33bad9b138ca07d4a4a1650a2c2686acea05727e2a78962a840ae428f55627516e73c83dd8893b02358e81b524b4d99fda6df52b3a8d7a5291326e7ac9d773c5b43b8444554ef5aea104a738ed650aa979674bbed38da58ac29d87c29d387d80b526065baeb073ce65f075ccb56e47533aef357dceaa8293a523c5f6f790be90e4731123d3c6152a70576e90b4ab5bc5ead01576c68ab633ff7d36dcde2a0b2c68897e1acfc4d6483aaaeb635dd63c96b2b6a7a2bfe042f6aed82e5363aa850aace12ee3b1a93f30d8ab9537df483152a5527faca21efc9981b304f11fc95336f5b9637b174c5a0659e2b22e159a9fed4b8e93047371175b1d6d9cc8ab745f3b2281537d1c75fb9451871864efa5d184c38c185fd203de206751b92620f7c369e031d2041e152040920ac2c5ab5340bfc9d0561176abf10a147287ea90758575ac6a9f5ac9f390d0d5b23ee12af583383d994e22c0cf42383834bcd3ada1b3825a0664d8f3fb678261d57601ddf94a8a68a7c273a18c08aa99c7ad8c6c42eab67718843597ec9930457359dfdfbce024afc2dcf9348579a57d8d3490b2fa99f278f1c37d87dad9b221acd575192ffae1784f8e60ec7cee4068b6b988f0433d96d6a1b1865f4e155e9fe020279f434f3bf1bd117b717b92f6cd1cc9bea7d45978bcc3f24bda631a36910110a6ec06da35f8966c9279d130347594f13e9e07514fa370754d1424c0a1545c5070ef9fb2acd14233e8a50bfc5978b5bdf8bc1714731f798d21e2004117c61f2989dd44f0cf027b27d4019e81ed4b5c31db347c4a3a4d85048d7093cf16753d7b0d15e078f5c7a5205dc2f87e330a1f716738dce1c6180e9d02869b5546f1c4d2748f8c90d9693cba4e0079297d22fd61402dea32ff0eb69ebd65a5d0b687d87e3a8b2c42b648aa723c7c7daf37abcc4bb85caea2ee8f55bec20e913b3324ab8f5c3304f820d42ad1b9f2ffc1a3af9927136b4419e1e579ab4c2ae3c776d293d397d575df181e6cae0a4ada5d67ecea171cca3288d57c7bbdaee3befe745fb7d634f70386d873b90c4d6c6596bb65af68f9e5121e67ebf0d89d3c909ceedfb32ce9575a7758ff080724e1ab5d5f43074ecb53a479af21ed03d7b6899c36631c0166f9d47e5e1d4528a5d3d3f744029c4b1c190cbfbad06f5f83f7ad0429fa9a2719c56ffe3783460e166de2d8>';
            if (i1Val) interfaceOptions += `\nI1 = ${i1Val}`;

            ['i2', 'i3', 'i4', 'i5'].forEach((id, index) => {
                const val = document.getElementById(id)?.value.trim();
                if (val) interfaceOptions += `\nI${index + 2} = ${val}`;
            });
        } else if (isWiresock) {
            const idVal = document.getElementById('id')?.value || 'apteka.ru';
            const ipVal = document.getElementById('ip')?.value || 'quic';
            const ibVal = document.getElementById('ib')?.value || 'curl';

            if (idVal) interfaceOptions += `\nId = ${idVal}`;
            if (ipVal) interfaceOptions += `\nIp = ${ipVal}`;
            if (ibVal) interfaceOptions += `\nIb = ${ibVal}`;
        }
    }

    // --- AWG 3.0 ---
    const isAwg3 = document.getElementById('switchOption3')?.checked;
    const getValue = (id) => {
        const el = document.getElementById(id);
        return el?.value.trim() || el?.placeholder || '';
    };

    const cpa = isAwg3 ? getValue('cpaInput') : '';
    const rkat = isAwg3 ? getValue('rkatInput') : '';
    const rt = isAwg3 ? getValue('rtInput') : '';
    const rat = isAwg3 ? getValue('ratInput') : '';
    const kt = isAwg3 ? getValue('ktInput') : '';
    const mha = isAwg3 ? getValue('mhaInput') : '';

    if (isAwg3) {
        if (cpa) interfaceOptions += `\nContentPaddingAddition = ${cpa}`;
        if (rkat) interfaceOptions += `\nRekeyAfterTime = ${rkat}`;
        if (rt) interfaceOptions += `\nRekeyTimeout = ${rt}`;
        if (rat) interfaceOptions += `\nRejectAfterTime = ${rat}`;
        if (kt) interfaceOptions += `\nKeepaliveTimeout = ${kt}`;
        if (mha) interfaceOptions += `\nMaxHandshakeAttempts = ${mha}`;
    }

    // --- AWG 3.1 ---
    const isAwg31 = document.getElementById('switchOption6')?.checked;
    const isRandomTrailers = document.getElementById('switchOption7')?.checked;
    const isDisableCookies = document.getElementById('switchOption8')?.checked;

    if (isAwg31) {
        if (isRandomTrailers) interfaceOptions += `\nRandomTrailers = on`;
        if (isDisableCookies) interfaceOptions += `\nDisableCookies = on`;
    }

    let cleanName = server.name.replace('-FREE#', ' ').replace(/_/g, ' ');

    const flag = getFlagEmoji(server.exitCountry);
    if (flag) {
        cleanName = `${flag} ${cleanName}`;
    }

    // --- خروجی Clash ---
    if (isClash) {
        let awgOptionsYaml = '';
        if (isAwg1) {
            awgOptionsYaml += `\n    jc: ${jc}\n    jmin: ${jmin}\n    jmax: ${jmax}`;
        }
        if (isAwg2) {
            if (i1Val) awgOptionsYaml += `\n    i1: ${i1Val}`;
            ['i2', 'i3', 'i4', 'i5'].forEach((id) => {
                let val = document.getElementById(id)?.value.trim();
                if (val) awgOptionsYaml += `\n    ${id}: ${val}`;
            });
        }
        if (isAwg3) {
            if (cpa) awgOptionsYaml += `\n    content-padding-addition: ${cpa}`;
            if (rkat) awgOptionsYaml += `\n    rekey-after-time: ${rkat}`;
            if (rt) awgOptionsYaml += `\n    rekey-timeout: ${rt}`;
            if (rat) awgOptionsYaml += `\n    reject-after-time: ${rat}`;
            if (kt) awgOptionsYaml += `\n    keepalive-timeout: ${kt}`;
            if (mha) awgOptionsYaml += `\n    max-handshake-attempts: ${mha}`;
        }
        if (isAwg31) {
            if (isRandomTrailers) awgOptionsYaml += `\n    random-trailers: true`;
            if (isDisableCookies) awgOptionsYaml += `\n    disable-cookies: true`;
        }

        const amneziaBlock = awgOptionsYaml ? `\n  amnezia-wg-option:${awgOptionsYaml}` : '';

        return `proton: &proton
  type: wireguard
  ip: 10.2.0.2
  ipv6: 2a07:b944::2:2
  private-key: ${wgPrivKeyBase64}
  udp: true
  mtu: ${mtuVal}
  remote-dns-resolve: true
  dns: [10.2.0.1, 2a07:b944::2:1]
  port: ${selectedPort}${amneziaBlock}

proxies:
- name: "${cleanName}"
  <<: *proton
  server: ${server.entryIp}
  public-key: ${server.publicKey}

proxy-groups:
- name: ProtonVPN
  type: select
  icon: https://res.cloudinary.com/dbulfrlrz/image/upload/v1703162849/static/logos/icons/vpn_f9embt.svg
  proxies:
    - "${cleanName}"
  url: 'http://speed.cloudflare.com/'
rules:
- MATCH,ProtonVPN`;
    }

    const excludeLan = document.getElementById('switchOption4')?.checked;
    const allowedIPs = excludeLan
        ? '1.0.0.0/8, 2.0.0.0/7, 4.0.0.0/6, 8.0.0.0/7, 11.0.0.0/8, 12.0.0.0/6, 16.0.0.0/4, 32.0.0.0/3, 64.0.0.0/3, 96.0.0.0/4, 112.0.0.0/5, 120.0.0.0/6, 124.0.0.0/7, 126.0.0.0/8, 128.0.0.0/3, 160.0.0.0/5, 168.0.0.0/8, 169.0.0.0/9, 169.128.0.0/10, 169.192.0.0/11, 169.224.0.0/12, 169.240.0.0/13, 169.248.0.0/14, 169.252.0.0/15, 169.255.0.0/16, 170.0.0.0/7, 172.0.0.0/12, 172.32.0.0/11, 172.64.0.0/10, 172.128.0.0/9, 173.0.0.0/8, 174.0.0.0/7, 176.0.0.0/4, 192.0.0.0/9, 192.128.0.0/11, 192.160.0.0/13, 192.169.0.0/16, 192.170.0.0/15, 192.172.0.0/14, 192.176.0.0/12, 192.192.0.0/10, 193.0.0.0/8, 194.0.0.0/7, 196.0
