const http = require('http');
const server = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Content-Type', 'application/json;charset=utf-8');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end(JSON.stringify({ msg: "预检通过" }));
        return;
    }

    let body = [];
    req.on('data', chunk => body.push(chunk));
    req.on('end', () => {
        const rawStr = Buffer.concat(body).toString();
        const urlObj = new URL(req.url, `http://${ req.headers.host }`);
        const query = Object.fromEntries(urlObj.searchParams);
        let requestBody = null;
        const contentType = req.headers['content-type'] || '';

        try {
            if (rawStr) {
                if (contentType.includes('application/json')) {
                    // JSON格式
                    requestBody = JSON.parse(rawStr);
                } else if (contentType.includes('application/x-www-form-urlencoded')) {
                    // url编码表单
                    const params = new URLSearchParams(rawStr);
                    requestBody = Object.fromEntries(params);
                } else {
                    // 其他类型原样返回原始字符串
                    requestBody = { rawBody: rawStr, note: "未知content-type" };
                }
            }
        } catch (e) {
            requestBody = { rawBody: rawStr, error: e.message };
        }

        const result = {
            method: req.method,
            path: urlObj.pathname,
            query: query,
            body: requestBody,
            headers: req.headers
        };

        console.log("==================== 收到新请求 ====================");
        console.log(result);
        console.log("====================================================");
        res.end(JSON.stringify(result, null, 2));
    });
});

const port = 3000;
server.listen(port, () => {
    console.log(`原生http服务启动成功：http://127.0.0.1:${ port }`);
});
