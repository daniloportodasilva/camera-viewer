document.addEventListener('DOMContentLoaded', () => {
    const cameraFeed = document.getElementById('cameraFeed');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const statusIndicator = document.getElementById('statusIndicator');
    const statusInfo = document.getElementById('statusInfo');
    const btnReconectar = document.getElementById('btnReconectar');
    const btnFullscreen = document.getElementById('btnFullscreen');

    // Estado
    let isOnline = false;
    let reconnectAttempts = 0;
    const MAX_RECONNECT_ATTEMPTS = 5;

    // Atualiza o status visual
    function updateStatus(status, message) {
        statusIndicator.className = `status ${status}`;
        
        const icons = {
            online: '🟢',
            offline: '🔴',
            loading: '🟡'
        };
        
        const labels = {
            online: 'Online',
            offline: 'Offline',
            loading: 'Conectando...'
        };
        
        statusIndicator.innerHTML = `${icons[status] || '⚫'} ${labels[status] || status}`;
        
        if (message) {
            const statusText = document.querySelector('.status-text');
            if (statusText) {
                statusText.textContent = message;
            }
        }
    }

    // Verifica o status da câmera
    async function checkCameraStatus() {
        try {
            const response = await fetch('/api/status');
            const data = await response.json();
            
            statusInfo.innerHTML = `
                <p>✅ <strong>Servidor:</strong> Online</p>
                <p>📡 <strong>Câmera:</strong> ${data.camera}</p>
                <p>🕐 <strong>Última atualização:</strong> ${new Date(data.timestamp).toLocaleString()}</p>
            `;
            
            return true;
        } catch (error) {
            statusInfo.innerHTML = `
                <p class="error">❌ Erro ao conectar ao servidor</p>
                <p class="error">${error.message}</p>
            `;
            return false;
        }
    }

    // Gerencia o carregamento da imagem
    function handleImageLoad() {
        loadingOverlay.classList.add('hidden');
        isOnline = true;
        reconnectAttempts = 0;
        updateStatus('online');
        checkCameraStatus();
    }

    function handleImageError() {
        loadingOverlay.classList.remove('hidden');
        isOnline = false;
        
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
            reconnectAttempts++;
            updateStatus('loading', `Tentativa ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}`);
            
            // Tenta reconectar após 3 segundos
            setTimeout(() => {
                cameraFeed.src = '/api/stream?' + Date.now();
            }, 3000);
        } else {
            updateStatus('offline', 'Falha na conexão');
            statusInfo.innerHTML = `
                <p class="error">❌ Não foi possível conectar à câmera</p>
                <p class="error">Verifique as configurações no server.js</p>
                <p style="color: #ffdd00; margin-top: 10px;">
                    💡 Dicas:<br>
                    - Confirme o IP da câmera<br>
                    - Verifique usuário e senha<br>
                    - Teste em: /api/discover
                </p>
            `;
        }
    }

    // Event Listeners
    cameraFeed.addEventListener('load', handleImageLoad);
    cameraFeed.addEventListener('error', handleImageError);

    // Botão Reconectar
    btnReconectar.addEventListener('click', () => {
        reconnectAttempts = 0;
        updateStatus('loading', 'Reconectando...');
        loadingOverlay.classList.remove('hidden');
        cameraFeed.src = '/api/stream?' + Date.now();
        checkCameraStatus();
    });

    // Botão Tela Cheia
    btnFullscreen.addEventListener('click', () => {
        const container = document.querySelector('.camera-container');
        if (!document.fullscreenElement) {
            container.requestFullscreen().catch(err => {
                console.error('Erro ao entrar em tela cheia:', err);
            });
        } else {
            document.exitFullscreen();
        }
    });

    // Inicialização
    async function init() {
        updateStatus('loading', 'Iniciando...');
        const serverOk = await checkCameraStatus();
        
        if (serverOk) {
            // Aguarda o carregamento da imagem
            setTimeout(() => {
                if (!isOnline) {
                    // Se não carregou em 5 segundos, tenta forçar
                    cameraFeed.src = '/api/stream?' + Date.now();
                }
            }, 5000);
        } else {
            updateStatus('offline', 'Servidor indisponível');
        }
    }

    init();

    // Atualiza status periodicamente
    setInterval(() => {
        if (isOnline) {
            checkCameraStatus();
        }
    }, 30000); // A cada 30 segundos
});
