const http = require('http');
const fs = require('fs');

const server = http.createServer((req, res) => {
    // 跨域
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        return res.end();
    }

    const urlObj = new URL(req.url, `http://${ req.headers.host }`);
    const result = {
        method: req.method,
        path: urlObj.pathname,
        query: {},
        body: {},
        files: [],
        headers: req.headers
    };
    urlObj.searchParams.forEach((v, k) => result.query[k] = v);

    const contentType = req.headers['content-type'] || '';
    const chunks = [];

    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
        const rawBuffer = Buffer.concat(chunks);
        const rawStr = rawBuffer.toString('utf8');

        // 1. JSON
        if (contentType.includes('application/json')) {
            try {
                result.body = JSON.parse(rawStr);
            } catch (e) {
                result.body = { rawBody: rawStr, error: 'JSON解析失败' };
            }
            finish();
        }
        // 2. urlencoded
        else if (contentType.includes('application/x-www-form-urlencoded')) {
            const params = new URLSearchParams(rawStr);
            params.forEach((v, k) => result.body[k] = v);
            finish();
        }
        // 3. multipart/form-data 手写解析
        else if (contentType.includes('multipart/form-data')) {
            // 取出分隔符 boundary
            const match = contentType.match(/boundary=(.+)/);
            if (!match) {
                result.body.error = "无法获取boundary";
                finish();
                return;
            }
            const boundary = `--${ match[1] }`;
            const boundaryEnd = boundary + '--';
            const parts = rawStr.split(boundary);

            for (const part of parts) {
                const trimPart = part.trim();
                if (!trimPart || trimPart === boundaryEnd) continue;

                const [headerStr, ...bodyArr] = trimPart.split('\r\n\r\n');
                const bodyContent = bodyArr.join('\r\n\r\n').replace(/\r\n$/, '');

                // 解析头部
                const headerLines = headerStr.split('\r\n');
                let fieldname = null;
                let filename = null;
                let mimeType = null;

                for (const line of headerLines) {
                    const dispMatch = line.match(/Content-Disposition: form-data; name="([^"]+)"(; filename="([^"]+)")?/);
                    if (dispMatch) {
                        fieldname = dispMatch[1];
                        filename = dispMatch[3];
                    }
                    const typeMatch = line.match(/Content-Type:\s*(.+)/);
                    if (typeMatch) {
                        mimeType = typeMatch[1];
                    }
                }

                if (filename) {
                    // 文件
                    const fileInfo = {
                        fieldname,
                        filename,
                        mimeType,
                        size: Buffer.byteLength(bodyContent),
                    };
                    result.files.push(fileInfo);
                    console.log('[原生解析] 上传文件信息：', fileInfo);
                } else if (fieldname) {
                    // 普通表单字段
                    result.body[fieldname] = bodyContent;
                }
            }
            finish();
        }
        // 4. GET等无body
        else {
            finish();
        }

        function finish() {
            console.log('\n======== 请求完整信息 ========');
            console.log(result);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(result, null, 2));
        }
    });
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`✅ 原生零依赖服务启动 http://127.0.0.1:${ PORT }`);
});
