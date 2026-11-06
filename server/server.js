const express = require('express');
const cors = require('cors');
const app = express();
const port = 3000;

// 1. 跨域中间件最先注册
app.use(cors());
// 2. json解析（接收前端 application/json）
app.use(express.json());
// 3. 表单解析（接收前端 urlencoded 表单数据）
app.use(express.urlencoded({ extended: true }));

// Express5 捕获全部路由
app.all('/{*splat}', (req, res) => {
    const data = {
        method: req.method,
        path: req.path,
        query: req.query,
        // Express5 req.body没数据是undefined，转成null方便看
        body: req.body ?? null,
        headers: req.headers
    };

    console.log("==================== 收到新请求 ====================");
    console.log(data);
    console.log("====================================================");

    res.json(data);
});

app.listen(port, () => {
    console.log(`express5服务启动：http://127.0.0.1:${ port }`);
});
