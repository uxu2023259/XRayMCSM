// HTML from "index.html"
export const DAEMON_INDEX_HTML = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>XRayMCSM 守护进程</title>
    <style>
      body {
        margin: 0;
        padding: 24px;
        color: #222;
        background: #e8edf2;
        font: 14px/1.6 Tahoma, Arial, sans-serif;
      }

      main {
        max-width: 680px;
        margin: 6vh auto;
        border: 1px solid #8296aa;
        background: #fff;
      }

      header {
        padding: 10px 16px;
        color: #fff;
        background: #28577f;
        border-bottom: 1px solid #153c5d;
        font-weight: bold;
      }

      section {
        padding: 18px 20px 20px;
      }

      h1 {
        margin: 0 0 12px;
        font-size: 20px;
      }

      p {
        margin: 10px 0;
      }

      .protocol {
        margin-top: 16px;
        padding: 8px 10px;
        border: 1px solid #c2ccd6;
        background: #f3f6f8;
      }

      a {
        color: #174a78;
      }

      @media (max-width: 540px) {
        body {
          padding: 12px;
        }

        main {
          margin: 4vh auto;
        }

        section {
          padding: 14px;
        }
      }
    </style>
  </head>
  <body>
    <main>
      <header>XRayMCSM 守护进程</header>
      <section>
        <h1>守护进程正在运行</h1>
        <p>当前端口运行着 XRayMCSM 守护进程。请从管理面板添加节点并使用访问令牌连接。</p>
        <p>如果此端口经过反向代理或网络映射，请确认 WebSocket 连接可以正常通过。</p>
        <div class="protocol">连接协议：WebSocket</div>
        <p>连接方式请参阅：<a href="https://docs.mcsmanager.com/advanced/distributed.html#daemon-key" target="_blank" rel="noopener noreferrer">节点连接文档</a></p>
      </section>
    </main>
  </body>
</html>`;
