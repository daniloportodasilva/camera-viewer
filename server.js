const express = require('express');
const path = require('path');
const cors = require('cors');
const ffmpeg = require('fluent-ffmpeg');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.static('public'));

// CONFIGURAÇÕES DA CÂMERA - ALTERE AQUI!
const CAMERA_CONFIG = {
    ip: '192.168.1.100',        // IP da sua câmera
    usuario: 'admin',            // Usuário da câmera
    senha: '123456',             // Senha da câmera
    porta: 554,                  // Porta RTSP (padrão 554)
    stream: 'stream1'            // Caminho do stream (pode ser stream1, stream2, etc.)
};

// Constrói a URL RTSP
const getRTSPUrl = () => {
    return `rtsp://${CAMERA_CONFIG.usuario}:${CAMERA_CONFIG.senha}@${CAMERA_CONFIG.ip}:${CAMERA_CONFIG.porta}/${CAMERA_CONFIG.stream}`;
};

// Rota para testar se o servidor está funcionando
app.get('/api/status', (req, res) => {
    res.json({
        status: 'online',
        camera: CAMERA_CONFIG.ip,
        timestamp: new Date().toISOString()
    });
});

// ROTA PRINCIPAL: Retorna o stream MJPEG
app.get('/api/stream', (req, res) => {
    const rtspUrl = getRTSPUrl();
    console.log(`🔄 Conectando à câmera: ${rtspUrl}`);

    // Headers para MJPEG streaming
    res.writeHead(200, {
        'Content-Type': 'multipart/x-mixed-replace; boundary=--myboundary',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
    });

    // Comando FFmpeg para converter RTSP para MJPEG
    const command = ffmpeg(rtspUrl)
        .inputOptions([
            '-rtsp_transport tcp',     // Usa TCP para maior estabilidade
            '-timeout 3000000'          // Timeout de 3 segundos
        ])
        .outputOptions([
            '-c:v mjpeg',               // Codec MJPEG
            '-q:v 5',                   // Qualidade (1-31, menor é melhor)
            '-f mjpeg',                 // Formato MJPEG
            '-an'                       // Sem áudio
        ])
        .on('start', (commandLine) => {
            console.log('✅ Stream iniciado com FFmpeg');
        })
        .on('error', (err) => {
            console.error('❌ Erro no FFmpeg:', err.message);
            res.write(`--myboundary\r\n`);
            res.write(`Content-Type: text/html\r\n\r\n`);
            res.write(`<h2>❌ Erro ao conectar à câmera</h2>`);
            res.write(`<p>${err.message}</p>`);
            res.write(`<p>Verifique se a câmera está ligada e as configurações estão corretas.</p>`);
            res.end();
        })
        .on('end', () => {
            console.log('⏹️ Stream finalizado');
            res.end();
        });

    // Pipe do output do FFmpeg para a resposta HTTP
    command.pipe(res, { end: true });
});

// ROTA PARA TESTE: Tenta identificar os streams disponíveis
app.get('/api/discover', async (req, res) => {
    const possibleStreams = ['stream1', 'stream2', 'stream3', 'live', 'h264', 'ch0'];
    const results = [];

    for (const stream of possibleStreams) {
        const testUrl = `rtsp://${CAMERA_CONFIG.usuario}:${CAMERA_CONFIG.senha}@${CAMERA_CONFIG.ip}:${CAMERA_CONFIG.porta}/${stream}`;
        results.push({
            stream: stream,
            url: testUrl,
            status: 'pending' // Na prática, você testaria com FFmpeg aqui
        });
    }

    res.json({
        message: 'Teste de descoberta de streams',
        camera: CAMERA_CONFIG.ip,
        streams_to_test: results,
        sugestao: 'Tente alterar a configuração "stream" no server.js para: stream1, stream2, stream3, live, h264, ch0'
    });
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log('\n========================================');
    console.log('📷 CÂMERA VIEWER - iM7 S');
    console.log('========================================');
    console.log(`✅ Servidor rodando em: http://localhost:${PORT}`);
    console.log(`📺 Visualizar câmera: http://localhost:${PORT}`);
    console.log(`🔧 Status da API: http://localhost:${PORT}/api/status`);
    console.log(`🔍 Descobrir streams: http://localhost:${PORT}/api/discover`);
    console.log('========================================');
    console.log(`📌 Configuração atual:`);
    console.log(`   IP: ${CAMERA_CONFIG.ip}`);
    console.log(`   Usuário: ${CAMERA_CONFIG.usuario}`);
    console.log(`   Stream: ${CAMERA_CONFIG.stream}`);
    console.log('========================================\n');
});
