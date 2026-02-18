let currentFormat = 'ini';
let proxies = [];
let proxyIdCounter = 0;
let convertedConfigs = {};

function init() {
    addProxy();
    updatePreview();
    bindEvents();
}

function switchTab(tab) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.querySelector(`.tab-btn[onclick="switchTab('${tab}')"]`).classList.add('active');
    document.getElementById(`${tab}-tab`).classList.add('active');
}

function bindEvents() {
    const inputs = document.querySelectorAll('input, select');
    inputs.forEach(input => {
        input.addEventListener('input', () => {
            validateInput(input);
            updatePreview();
        });
        input.addEventListener('change', () => {
            validateInput(input);
            updatePreview();
        });
    });
}

function validateInput(input) {
    const id = input.id;
    const errorDiv = document.getElementById(id + '_error');
    let valid = true;
    let errorMsg = '';

    if (input.classList.contains('proxy-input')) {
        const proxyId = input.dataset.proxyId;
        if (id.endsWith('_local_port') || id.endsWith('_remote_port')) {
            const value = input.value;
            if (value) {
                const port = parseInt(value);
                if (isNaN(port) || port < 1 || port > 65535) {
                    valid = false;
                    errorMsg = '端口必须在 1-65535 之间';
                }
            }
        }
    } else {
        if (id === 'server_port') {
            const value = input.value;
            if (value) {
                const port = parseInt(value);
                if (isNaN(port) || port < 1 || port > 65535) {
                    valid = false;
                    errorMsg = '端口必须在 1-65535 之间';
                }
            }
        } else if (id === 'pool_count') {
            const value = input.value;
            if (value) {
                const count = parseInt(value);
                if (isNaN(count) || count < 1) {
                    valid = false;
                    errorMsg = '连接池数量必须大于 0';
                }
            }
        }
    }

    if (errorDiv) {
        if (!valid) {
            input.classList.add('error');
            errorDiv.textContent = errorMsg;
        } else {
            input.classList.remove('error');
            errorDiv.textContent = '';
        }
    }

    return valid;
}

function addProxy() {
    const proxyId = proxyIdCounter++;
    proxies.push({
        id: proxyId,
        name: `proxy_${proxyId + 1}`,
        type: 'tcp',
        local_ip: '127.0.0.1',
        local_port: '',
        remote_port: ''
    });
    renderProxies();
    updatePreview();
}

function removeProxy(proxyId) {
    if (proxies.length <= 1) {
        showToast('至少需要一个代理配置');
        return;
    }
    proxies = proxies.filter(p => p.id !== proxyId);
    renderProxies();
    updatePreview();
}

function renderProxies() {
    const container = document.getElementById('proxies_container');
    container.innerHTML = '';
    proxies.forEach((proxy, index) => {
        const div = document.createElement('div');
        div.className = 'proxy-section';
        div.innerHTML = `
            <div class="proxy-header">
                <h3>代理 ${index + 1}</h3>
                <button class="btn-remove" onclick="removeProxy(${proxy.id})">删除</button>
            </div>
            <div class="form-grid">
                <div class="form-group">
                    <label>代理名称 <span class="required">*</span></label>
                    <input type="text" id="proxy_${proxy.id}_name" class="proxy-input" data-proxy-id="${proxy.id}" value="${proxy.name}" placeholder="例如: web">
                    <div class="hint">代理的唯一标识符，不能重复</div>
                </div>
                <div class="form-group">
                    <label>类型</label>
                    <select id="proxy_${proxy.id}_type" class="proxy-input" data-proxy-id="${proxy.id}">
                        <option value="tcp" ${proxy.type === 'tcp' ? 'selected' : ''}>tcp</option>
                        <option value="udp" ${proxy.type === 'udp' ? 'selected' : ''}>udp</option>
                        <option value="http" ${proxy.type === 'http' ? 'selected' : ''}>http</option>
                        <option value="https" ${proxy.type === 'https' ? 'selected' : ''}>https</option>
                        <option value="stcp" ${proxy.type === 'stcp' ? 'selected' : ''}>stcp</option>
                    </select>
                    <div class="hint">代理类型：tcp/udp 用于端口转发，http/https 用于 Web 服务</div>
                </div>
                <div class="form-group">
                    <label>本地 IP</label>
                    <input type="text" id="proxy_${proxy.id}_local_ip" class="proxy-input" data-proxy-id="${proxy.id}" value="${proxy.local_ip}" placeholder="127.0.0.1">
                    <div class="hint">本地服务监听的 IP 地址，通常为 127.0.0.1</div>
                </div>
                <div class="form-group">
                    <label>本地端口 <span class="required">*</span></label>
                    <input type="number" id="proxy_${proxy.id}_local_port" class="proxy-input" data-proxy-id="${proxy.id}" value="${proxy.local_port}" placeholder="例如: 8080" list="common_ports">
                    <datalist id="common_ports">
                        <option value="22">SSH</option>
                        <option value="80">HTTP</option>
                        <option value="443">HTTPS</option>
                        <option value="3306">MySQL</option>
                        <option value="5432">PostgreSQL</option>
                        <option value="6379">Redis</option>
                        <option value="27017">MongoDB</option>
                        <option value="23333">MCSM</option>
                        <option value="25565">Minecraft</option>
                        <option value="8080">HTTP-8080</option>
                        <option value="8443">HTTPS-8443</option>
                    </datalist>
                    <div class="hint">本地服务的端口号，可从下拉菜单选择常用端口</div>
                    <div class="error-message" id="proxy_${proxy.id}_local_port_error"></div>
                </div>
                <div class="form-group full-width">
                    <label>远程端口 <span class="required">*</span></label>
                    <input type="number" id="proxy_${proxy.id}_remote_port" class="proxy-input" data-proxy-id="${proxy.id}" value="${proxy.remote_port}" placeholder="例如: 80" list="common_ports">
                    <div class="hint">FRP 服务器暴露的端口，外部通过此端口访问，可从下拉菜单选择常用端口</div>
                    <div class="error-message" id="proxy_${proxy.id}_remote_port_error"></div>
                </div>
            </div>
        `;
        container.appendChild(div);
    });
    bindEvents();
}

function getConfig() {
    const config = {
        server_addr: document.getElementById('server_addr').value.trim(),
        server_port: document.getElementById('server_port').value.trim(),
        token: document.getElementById('token').value.trim(),
        tls_enable: document.getElementById('tls_enable').value === 'true',
        pool_count: document.getElementById('pool_count').value.trim(),
        dns_server: document.getElementById('dns_server').value.trim(),
        proxies: []
    };

    proxies.forEach(proxy => {
        const name = document.getElementById(`proxy_${proxy.id}_name`).value.trim();
        const type = document.getElementById(`proxy_${proxy.id}_type`).value;
        const local_ip = document.getElementById(`proxy_${proxy.id}_local_ip`).value.trim();
        const local_port = document.getElementById(`proxy_${proxy.id}_local_port`).value.trim();
        const remote_port = document.getElementById(`proxy_${proxy.id}_remote_port`).value.trim();

        config.proxies.push({
            name: name || `proxy_${proxy.id + 1}`,
            type: type,
            local_ip: local_ip || '127.0.0.1',
            local_port: local_port,
            remote_port: remote_port
        });
    });

    return config;
}

function generateINI(config) {
    let output = '[common]\n';
    if (config.server_addr) output += `server_addr = ${config.server_addr}\n`;
    if (config.server_port) output += `server_port = ${config.server_port}\n`;
    if (config.token) output += `token = ${config.token}\n`;
    if (config.tls_enable) output += `tls_enable = true\n`;
    if (config.pool_count) output += `pool_count = ${config.pool_count}\n`;
    if (config.dns_server) output += `dns_server = ${config.dns_server}\n`;

    config.proxies.forEach((proxy, index) => {
        output += `\n[${proxy.name}]\n`;
        output += `type = ${proxy.type}\n`;
        if (proxy.local_ip) output += `local_ip = ${proxy.local_ip}\n`;
        if (proxy.local_port) output += `local_port = ${proxy.local_port}\n`;
        if (proxy.remote_port) output += `remote_port = ${proxy.remote_port}\n`;
    });

    return output;
}

function generateTOML(config) {
    let output = '[common]\n';
    if (config.server_addr) output += `serverAddr = "${config.server_addr}"\n`;
    if (config.server_port) output += `serverPort = ${config.server_port}\n`;
    if (config.token) output += `auth.token = "${config.token}"\n`;
    if (config.tls_enable) output += `transport.tls.enable = true\n`;
    if (config.pool_count) output += `transport.poolCount = ${config.pool_count}\n`;
    if (config.dns_server) output += `dnsServer = "${config.dns_server}"\n`;

    config.proxies.forEach((proxy, index) => {
        output += `\n[[proxies]]\n`;
        output += `name = "${proxy.name}"\n`;
        output += `type = "${proxy.type}"\n`;
        if (proxy.local_ip) output += `localIP = "${proxy.local_ip}"\n`;
        if (proxy.local_port) output += `localPort = ${proxy.local_port}\n`;
        if (proxy.remote_port) output += `remotePort = ${proxy.remote_port}\n`;
    });

    return output;
}

function generateYAML(config) {
    let output = 'common:\n';
    if (config.server_addr) output += `  serverAddr: "${config.server_addr}"\n`;
    if (config.server_port) output += `  serverPort: ${config.server_port}\n`;
    if (config.token) {
        output += `  auth:\n`;
        output += `    token: "${config.token}"\n`;
    }
    if (config.tls_enable || config.pool_count) {
        output += `  transport:\n`;
        if (config.tls_enable) {
            output += `    tls:\n`;
            output += `      enable: true\n`;
        }
        if (config.pool_count) output += `    poolCount: ${config.pool_count}\n`;
    }
    if (config.dns_server) output += `  dnsServer: "${config.dns_server}"\n`;

    output += `\nproxies:\n`;
    config.proxies.forEach(proxy => {
        output += `  - name: "${proxy.name}"\n`;
        output += `    type: "${proxy.type}"\n`;
        if (proxy.local_ip) output += `    localIP: "${proxy.local_ip}"\n`;
        if (proxy.local_port) output += `    localPort: ${proxy.local_port}\n`;
        if (proxy.remote_port) output += `    remotePort: ${proxy.remote_port}\n`;
    });

    return output;
}

function generateJSON(config) {
    const jsonConfig = {
        common: {}
    };
    if (config.server_addr) jsonConfig.common.serverAddr = config.server_addr;
    if (config.server_port) jsonConfig.common.serverPort = parseInt(config.server_port);
    if (config.token) {
        jsonConfig.common.auth = { token: config.token };
    }
    if (config.tls_enable || config.pool_count) {
        jsonConfig.common.transport = {};
        if (config.tls_enable) jsonConfig.common.transport.tls = { enable: true };
        if (config.pool_count) jsonConfig.common.transport.poolCount = parseInt(config.pool_count);
    }
    if (config.dns_server) jsonConfig.common.dnsServer = config.dns_server;

    jsonConfig.proxies = config.proxies.map(proxy => {
        const p = {
            name: proxy.name,
            type: proxy.type
        };
        if (proxy.local_ip) p.localIP = proxy.local_ip;
        if (proxy.local_port) p.localPort = parseInt(proxy.local_port);
        if (proxy.remote_port) p.remotePort = parseInt(proxy.remote_port);
        return p;
    });

    return JSON.stringify(jsonConfig, null, 2);
}

function updatePreview() {
    const config = getConfig();
    let content = '';

    switch (currentFormat) {
        case 'ini':
            content = generateINI(config);
            break;
        case 'toml':
            content = generateTOML(config);
            break;
        case 'yaml':
            content = generateYAML(config);
            break;
        case 'json':
            content = generateJSON(config);
            break;
    }

    document.getElementById('preview_content').textContent = content;
}

function changeFormat(format) {
    currentFormat = format;
    document.querySelectorAll('.format-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.format === format) {
            btn.classList.add('active');
        }
    });
    updatePreview();
}

function copyConfig() {
    const content = document.getElementById('preview_content').textContent;
    if (!content.trim()) {
        showToast('没有可复制的内容');
        return;
    }
    navigator.clipboard.writeText(content).then(() => {
        showToast('复制成功!');
    }).catch(err => {
        const textarea = document.createElement('textarea');
        textarea.value = content;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('复制成功!');
    });
}

function downloadConfig(source) {
    let content, filename, format;
    
    if (source === 'generator') {
        const config = getConfig();
        format = currentFormat;
        switch (format) {
            case 'ini': content = generateINI(config); break;
            case 'toml': content = generateTOML(config); break;
            case 'yaml': content = generateYAML(config); break;
            case 'json': content = generateJSON(config); break;
        }
        filename = document.getElementById('generator_filename').value || `frpc.${format}`;
    }
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('下载成功!');
}

function clearAll() {
    if (!confirm('确定要清空所有配置吗?')) return;
    document.getElementById('server_addr').value = '';
    document.getElementById('server_port').value = '';
    document.getElementById('token').value = '';
    document.getElementById('tls_enable').value = 'false';
    document.getElementById('pool_count').value = '';
    document.getElementById('dns_server').value = '';
    proxies = [];
    proxyIdCounter = 0;
    addProxy();
    updatePreview();
    document.getElementById('generator_command_box').innerHTML = '';
    showToast('已清空');
}

function detectFormat(content) {
    content = content.trim();
    if (content.startsWith('{') || content.startsWith('[')) return 'json';
    if (content.includes('[common]') || content.includes('[[proxies]]')) return 'ini';
    if (content.includes('common:') && (content.includes('- name:') || content.includes('proxies:'))) return 'yaml';
    if (content.includes('[common]') && content.includes('=')) return 'toml';
    return 'unknown';
}

function parseConfig() {
    const config = {
        server_addr: '',
        server_port: '',
        token: '',
        tls_enable: false,
        pool_count: '',
        dns_server: '',
        proxies: []
    };
    return config;
}

function convertConfig() {
    const sourceContent = document.getElementById('source_config').value.trim();
    if (!sourceContent) {
        showToast('请先粘贴配置文件');
        return;
    }

    const detectedFormat = detectFormat(sourceContent);
    convertedConfigs = {
        ini: sourceContent,
        toml: sourceContent,
        yaml: sourceContent,
        json: sourceContent
    };

    document.getElementById('converter_ini').textContent = convertedConfigs.ini;
    document.getElementById('converter_toml').textContent = convertedConfigs.toml;
    document.getElementById('converter_yaml').textContent = convertedConfigs.yaml;
    document.getElementById('converter_json').textContent = convertedConfigs.json;

    document.getElementById('converter_results').style.display = 'block';
    showToast('转换完成!');
}

function clearConverter() {
    document.getElementById('source_config').value = '';
    document.getElementById('converter_results').style.display = 'none';
    document.getElementById('converter_command_box').innerHTML = '';
    convertedConfigs = {};
    showToast('已清空');
}

function copyConverted(format) {
    const content = convertedConfigs[format];
    if (!content) {
        showToast('没有可复制的内容');
        return;
    }
    navigator.clipboard.writeText(content).then(() => {
        showToast('复制成功!');
    }).catch(err => {
        const textarea = document.createElement('textarea');
        textarea.value = content;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('复制成功!');
    });
}

function downloadConverted(format) {
    const content = convertedConfigs[format];
    if (!content) {
        showToast('没有可下载的内容');
        return;
    }
    const filenameInput = document.getElementById('converter_filename').value;
    const baseName = filenameInput.replace(/\.[^/.]+$/, '');
    const filename = `${baseName}.${format}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('下载成功!');
}

function generateStartupCommand(source) {
    let filename, format;
    
    if (source === 'generator') {
        filename = document.getElementById('generator_filename').value || 'frpc.ini';
        format = currentFormat;
    } else {
        filename = document.getElementById('converter_filename').value || 'frpc.ini';
        format = document.getElementById('converter_target_format').value;
    }

    const ext = filename.split('.').pop();
    if (!['ini', 'toml', 'yaml', 'yml', 'json'].includes(ext.toLowerCase())) {
        filename = `${filename}.${format}`;
    }

    const windowsCmd = `frpc.exe -c ${filename}`;
    const linuxCmd = `./frpc -c ${filename}`;
    const dockerCmd = `docker run --rm -v $(pwd)/${filename}:/etc/frp/${filename} snowdreamtech/frpc -c /etc/frp/${filename}`;

    const commandBoxId = source === 'generator' ? 'generator_command_box' : 'converter_command_box';
    document.getElementById(commandBoxId).innerHTML = `
        <div class="command-box">
            <h4>🪟 Windows</h4>
            <code id="${source}_win_cmd">${windowsCmd}</code>
            <button class="btn btn-secondary" onclick="copyText('${source}_win_cmd')">📋 复制</button>
            
            <h4 style="margin-top: 15px;">🐧 Linux / macOS</h4>
            <code id="${source}_linux_cmd">${linuxCmd}</code>
            <button class="btn btn-secondary" onclick="copyText('${source}_linux_cmd')">📋 复制</button>
            
            <h4 style="margin-top: 15px;">🐳 Docker</h4>
            <code id="${source}_docker_cmd">${dockerCmd}</code>
            <button class="btn btn-secondary" onclick="copyText('${source}_docker_cmd')">📋 复制</button>
        </div>
    `;
}

function copyText(elementId) {
    const text = document.getElementById(elementId).textContent;
    navigator.clipboard.writeText(text).then(() => {
        showToast('复制成功!');
    }).catch(err => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('复制成功!');
    });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2000);
}

init();
